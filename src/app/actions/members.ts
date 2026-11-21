"use server";

import { revalidatePath } from "next/cache";
import { connectDB, hasDB } from "@/lib/db";
import { Department, User, UserBadge, XpLedger } from "@/models";
import {
  assertPermission,
  audit,
  generateTempPassword,
  hashPassword,
  permittedSession,
} from "@/lib/auth";
import { awardXp, grantBadge, revokeBadge, startNewSeason, touchStreak } from "@/lib/gamification";
import { randomCode, slugify } from "@/lib/utils";
import {
  DELEGATE,
  MEMBERSHIP_TRACKS,
  ROLE_LABEL,
  ROLES,
  assignPermissionFor,
  canActOnRole,
  isClubWide,
  isDelegateTrack,
  type MembershipTrack,
  type Role,
} from "@/lib/constants";
import type { ActionResult } from "@/app/actions/events";

function noDb(): ActionResult {
  return {
    ok: false,
    error: "The database is not connected yet. Add MONGODB_URI to .env.local to enable this.",
  };
}

/**
 * An Admin Dev account answers to no one in the club, so every action that
 * reaches into someone else's account checks this first. Anyone short of
 * another Admin Dev is turned away before a single field is touched.
 */
function guardTarget(actorRole: Role, target: { name: string; role?: string | null }) {
  if (canActOnRole(actorRole, target.role)) return null;
  return {
    ok: false as const,
    error: `${target.name} holds ${ROLE_LABEL.dev}. Only another ${ROLE_LABEL.dev} can change that account.`,
  };
}

/* ── Roles ─────────────────────────────────────────────────── */

/**
 * Roles are mutually exclusive: assigning one replaces whatever the member
 * held before. Exactly one Head per department is enforced here — promoting a
 * new Head demotes the sitting one to Co-Head.
 */
export async function assignRole(
  userId: string,
  role: Role,
  departmentId?: string | null,
): Promise<ActionResult & { demoted?: string }> {
  if (!hasDB()) return noDb();

  if (!ROLES.includes(role)) return { ok: false, error: "Unknown role." };

  const session = await permittedSession(assignPermissionFor(role));
  if (!session) {
    return { ok: false, error: `You can't assign ${ROLE_LABEL[role]}.` };
  }

  await connectDB();
  const user = await User.findById(userId);
  if (!user) return { ok: false, error: "Member not found." };

  // Taking the role off an Admin Dev is as restricted as handing it out.
  const blocked = guardTarget(session.role, user);
  if (blocked) return blocked;

  const clubWide = isClubWide(role);
  const onDelegateTrack = isDelegateTrack(user.membership);

  // Giving a delegate a role inside the club moves them onto the department
  // track: the two cannot be held at once.
  if (onDelegateTrack && role !== "member" && !departmentId && !clubWide) {
    return {
      ok: false,
      error: `${user.name} is a delegate. Pick a department to move them into before making them a ${ROLE_LABEL[role]}.`,
    };
  }

  const staysDelegate = onDelegateTrack && role === "member" && !departmentId;
  const targetDept = clubWide || staysDelegate ? null : (departmentId ?? user.department);

  if (!clubWide && !staysDelegate && !targetDept) {
    return { ok: false, error: `A ${ROLE_LABEL[role]} must belong to a department.` };
  }

  const previousRole = user.role;
  let demoted: string | undefined;

  // One Head per department.
  if (role === "head" && targetDept) {
    const sitting = await User.findOne({
      role: "head",
      department: targetDept,
      _id: { $ne: userId },
    });
    if (sitting) {
      sitting.role = "co_head";
      await sitting.save();
      demoted = sitting.name;
    }
  }

  user.role = role;
  user.department = targetDept as never;
  // Landing in a department is what takes someone off the delegate track.
  if (targetDept) user.membership = "department" as never;
  else if (staysDelegate) user.membership = "delegate" as never;
  await user.save();

  await audit({
    actor: session,
    action: "role.assign",
    entityType: "User",
    entityId: userId,
    summary: `${user.name} set to ${ROLE_LABEL[role]}${
      demoted ? ` (${demoted} demoted to Co-Head)` : ""
    }`,
    before: { role: previousRole },
    after: { role },
  });

  revalidatePath("/admin/roles");
  revalidatePath("/admin/members");
  revalidatePath("/about");
  return {
    ok: true,
    demoted,
    message: demoted
      ? `${user.name} is now Head. ${demoted} moved to Co-Head.`
      : `${user.name} is now ${ROLE_LABEL[role]}.`,
  };
}

export async function moveMemberToDepartment(
  userId: string,
  departmentId: string,
): Promise<ActionResult> {
  if (!hasDB()) return noDb();
  const session = await assertPermission("members.move");
  await connectDB();

  const user = await User.findById(userId);
  if (!user) return { ok: false, error: "Member not found." };
  const blocked = guardTarget(session.role, user);
  if (blocked) return blocked;
  if (isClubWide(user.role)) {
    return {
      ok: false,
      error: `${ROLE_LABEL[user.role as Role]}s are club-wide, not in a department.`,
    };
  }

  // Moving a Head out leaves the old department headless, which is fine —
  // but they cannot arrive as a second Head.
  if (user.role === "head") {
    const sitting = await User.findOne({
      role: "head",
      department: departmentId,
      _id: { $ne: userId },
    }).select("name");
    if (sitting) {
      return {
        ok: false,
        error: `That department already has a Head (${sitting.name}). Change their role first.`,
      };
    }
  }

  const before = user.department;
  const wasDelegate = isDelegateTrack(user.membership);
  user.department = departmentId as never;
  // Arriving in a department ends the delegate track.
  user.membership = "department" as never;
  await user.save();

  await audit({
    actor: session,
    action: "member.move",
    entityType: "User",
    entityId: userId,
    summary: wasDelegate
      ? `Moved ${user.name} from delegate into a department`
      : `Moved ${user.name} to a different department`,
    before: { department: String(before), membership: wasDelegate ? "delegate" : "department" },
    after: { department: departmentId, membership: "department" },
  });

  revalidatePath("/admin/members");
  revalidatePath("/admin/roles");
  revalidatePath("/leaderboard");
  return {
    ok: true,
    message: wasDelegate ? `${user.name} is no longer a delegate.` : `${user.name} moved.`,
  };
}

/**
 * Switch a member between the department track and the delegate track.
 *
 * A delegate keeps their account, XP, badges, streak and history — the only
 * thing that changes is that they stop belonging to a department. Because a
 * Head or Co-Head is a departmental post, anyone holding one drops to Member
 * on the way across, and the caller is told so.
 */
export async function setMembershipTrack(
  userId: string,
  track: MembershipTrack,
  departmentId?: string,
): Promise<ActionResult> {
  if (!hasDB()) return noDb();
  if (!MEMBERSHIP_TRACKS.includes(track)) {
    return { ok: false, error: "Unknown membership track." };
  }
  const session = await assertPermission("members.move");
  await connectDB();

  const user = await User.findById(userId);
  if (!user) return { ok: false, error: "Member not found." };
  const blocked = guardTarget(session.role, user);
  if (blocked) return blocked;

  const from: MembershipTrack = isDelegateTrack(user.membership) ? "delegate" : "department";
  if (from === track) {
    return {
      ok: false,
      error:
        track === "delegate"
          ? `${user.name} is already a delegate.`
          : `${user.name} is already in a department.`,
    };
  }

  if (isClubWide(user.role)) {
    return {
      ok: false,
      error: `${ROLE_LABEL[user.role as Role]}s lead the whole club — they cannot be delegates.`,
    };
  }

  let steppedDown = false;

  if (track === "delegate") {
    // Heads and Co-Heads run a department, so the post does not travel with them.
    if (user.role === "head" || user.role === "co_head") {
      user.role = "member" as never;
      steppedDown = true;
    }
    user.department = null as never;
    user.membership = "delegate" as never;
  } else {
    if (!departmentId) {
      return { ok: false, error: "Pick the department they are joining." };
    }
    const dept = await Department.findById(departmentId).select("name");
    if (!dept) return { ok: false, error: "That department no longer exists." };
    user.department = departmentId as never;
    user.membership = "department" as never;
  }

  await user.save();

  await audit({
    actor: session,
    action: "member.track",
    entityType: "User",
    entityId: userId,
    summary:
      track === "delegate"
        ? `${user.name} moved to ${DELEGATE.singular}`
        : `${user.name} moved from ${DELEGATE.singular} into a department`,
    before: { membership: from },
    after: { membership: track },
  });

  revalidatePath("/admin/members");
  revalidatePath("/admin/roles");
  revalidatePath("/leaderboard");
  revalidatePath("/about");

  return {
    ok: true,
    message:
      track === "delegate"
        ? `${user.name} is now a delegate${steppedDown ? " — they stepped down to Member first" : ""}.`
        : `${user.name} is now a department member.`,
  };
}

export async function setMemberStatus(userId: string, status: string): Promise<ActionResult> {
  if (!hasDB()) return noDb();
  const session = await assertPermission("members.suspend");
  await connectDB();

  const target = await User.findById(userId).select("name role");
  if (!target) return { ok: false, error: "Member not found." };
  const blocked = guardTarget(session.role, target);
  if (blocked) return blocked;

  const user = await User.findByIdAndUpdate(userId, { status }, { new: true });
  if (!user) return { ok: false, error: "Member not found." };

  await audit({
    actor: session,
    action: "member.status",
    entityType: "User",
    entityId: userId,
    summary: `${user.name} set to ${status}`,
  });

  revalidatePath("/admin/members");
  return { ok: true, message: `${user.name} is now ${status}.` };
}

export async function resetMemberPassword(
  userId: string,
): Promise<ActionResult & { password?: string }> {
  if (!hasDB()) return noDb();
  const session = await assertPermission("members.reset_password");
  await connectDB();

  const user = await User.findById(userId);
  if (!user) return { ok: false, error: "Member not found." };
  const blocked = guardTarget(session.role, user);
  if (blocked) return blocked;

  const password = generateTempPassword();
  user.passwordHash = await hashPassword(password);
  user.mustChangePassword = true;
  await user.save();

  await audit({
    actor: session,
    action: "member.reset_password",
    entityType: "User",
    entityId: userId,
    summary: `Reset password for ${user.name}`,
  });

  return {
    ok: true,
    password,
    message: "Temporary password generated. Copy it and send it to them directly.",
  };
}

export async function createMemberManually(input: {
  name: string;
  email: string;
  studentId: string;
  phone: string;
  departmentId: string;
  role: Role;
  /** Omitted means the department track, which is how most accounts are made. */
  membership?: MembershipTrack;
}): Promise<ActionResult & { password?: string }> {
  if (!hasDB()) return noDb();
  if (!ROLES.includes(input.role)) return { ok: false, error: "Unknown role." };
  // Creating the account is gated on the seat it arrives in, so nobody can
  // mint a role they would not be allowed to hand out afterwards.
  const session = await permittedSession(assignPermissionFor(input.role));
  if (!session) {
    return { ok: false, error: `You can't create a ${ROLE_LABEL[input.role]}.` };
  }
  await connectDB();

  const asDelegate = isDelegateTrack(input.membership);
  if (asDelegate && input.role !== "member") {
    return { ok: false, error: "Delegates hold no club post — add them as a Member." };
  }
  if (!asDelegate && !isClubWide(input.role) && !input.departmentId) {
    return { ok: false, error: "Pick a department, or add them as a delegate." };
  }

  const email = input.email.trim().toLowerCase();
  if (await User.exists({ email })) {
    return { ok: false, error: "That email already has an account." };
  }

  let username = slugify(input.name).replace(/-/g, ".");
  if (await User.exists({ username })) username = `${username}.${randomCode(3).toLowerCase()}`;

  const password = generateTempPassword();
  const user = await User.create({
    name: input.name,
    username,
    email,
    passwordHash: await hashPassword(password),
    role: input.role,
    membership: asDelegate ? "delegate" : "department",
    department: asDelegate || isClubWide(input.role) ? null : input.departmentId,
    status: "active",
    studentId: input.studentId,
    phone: input.phone,
    qrCode: `AX-${randomCode(8)}`,
    mustChangePassword: true,
  });

  await grantBadge(String(user._id), "new-recruit", session.sub);

  await audit({
    actor: session,
    action: "member.create",
    entityType: "User",
    entityId: String(user._id),
    summary: `Created account for ${input.name} as ${ROLE_LABEL[input.role]}${
      asDelegate ? " (delegate)" : ""
    }`,
  });

  revalidatePath("/admin/members");
  revalidatePath("/leaderboard");
  return {
    ok: true,
    password,
    message: `${input.name} added${asDelegate ? " as a delegate" : ""}. Share the temporary password.`,
  };
}

/* ── Any account, edited outright (Admin Dev) ───────────────────
   Everything above edits one facet of an account through the club's own
   rules — a role here, a department there. These two are the maintainer's
   way in: they rewrite the record itself, on any account, the President's
   included, which is why both sit behind "accounts.edit_any". */

export interface AccountEdit {
  name?: string;
  email?: string;
  username?: string;
  studentId?: string;
  phone?: string;
  faculty?: string;
  major?: string;
  academicYear?: string;
  bio?: string;
  status?: string;
  internalNotes?: string;
}

const EDITABLE_STATUSES = ["applicant", "active", "suspended", "alumni", "deactivated"];

export async function updateAccount(userId: string, input: AccountEdit): Promise<ActionResult> {
  if (!hasDB()) return noDb();
  const session = await assertPermission("accounts.edit_any");
  await connectDB();

  const user = await User.findById(userId);
  if (!user) return { ok: false, error: "Account not found." };

  const before = {
    name: user.name,
    email: user.email,
    username: user.username,
    status: user.status,
  };

  if (input.name !== undefined) {
    const name = input.name.trim();
    if (!name) return { ok: false, error: "A name cannot be blank." };
    user.name = name;
  }

  if (input.email !== undefined) {
    const email = input.email.trim().toLowerCase();
    if (!email.includes("@")) return { ok: false, error: "That email doesn't look right." };
    if (email !== user.email && (await User.exists({ email, _id: { $ne: userId } }))) {
      return { ok: false, error: "Another account already uses that email." };
    }
    user.email = email;
  }

  if (input.username !== undefined) {
    const username = slugify(input.username).replace(/-/g, ".");
    if (!username) return { ok: false, error: "A username cannot be blank." };
    if (username !== user.username && (await User.exists({ username, _id: { $ne: userId } }))) {
      return { ok: false, error: "Another account already uses that username." };
    }
    user.username = username;
  }

  if (input.status !== undefined) {
    if (!EDITABLE_STATUSES.includes(input.status)) {
      return { ok: false, error: "Unknown status." };
    }
    user.status = input.status as never;
  }

  for (const key of ["studentId", "phone", "faculty", "major", "academicYear", "bio", "internalNotes"] as const) {
    if (input[key] !== undefined) user[key] = input[key].trim() as never;
  }

  await user.save();

  await audit({
    actor: session,
    action: "account.edit",
    entityType: "User",
    entityId: userId,
    summary: `Edited ${user.name}'s account (${ROLE_LABEL[user.role as Role]})`,
    before,
    after: {
      name: user.name,
      email: user.email,
      username: user.username,
      status: user.status,
    },
  });

  revalidatePath("/admin/members");
  revalidatePath("/admin/roles");
  revalidatePath("/leaderboard");
  revalidatePath("/about");
  return { ok: true, message: `${user.name}'s account saved.` };
}

/**
 * Set a chosen password on any account, rather than the random one
 * resetMemberPassword hands out. Leaves `mustChangePassword` alone so the
 * maintainer can sign in as a test account without being made to change it.
 */
export async function setAccountPassword(
  userId: string,
  password: string,
): Promise<ActionResult> {
  if (!hasDB()) return noDb();
  const session = await assertPermission("accounts.edit_any");
  if (password.length < 8) {
    return { ok: false, error: "Use at least 8 characters." };
  }
  await connectDB();

  const user = await User.findById(userId);
  if (!user) return { ok: false, error: "Account not found." };

  user.passwordHash = await hashPassword(password);
  user.mustChangePassword = false;
  await user.save();

  await audit({
    actor: session,
    action: "account.set_password",
    entityType: "User",
    entityId: userId,
    summary: `Set a password directly on ${user.name}'s account`,
  });

  return { ok: true, message: `${user.name}'s password is set.` };
}

/* ── XP & badges ───────────────────────────────────────────── */

export async function awardXpManually(
  userId: string,
  amount: number,
  reason: string,
): Promise<ActionResult & { leveledUp?: boolean; levelName?: string }> {
  if (!hasDB()) return noDb();
  const session = await assertPermission("xp.award");
  if (!reason.trim()) return { ok: false, error: "Add a reason — it goes in the ledger." };
  if (!amount) return { ok: false, error: "Enter an amount." };

  await connectDB();
  const result = await awardXp({
    userId,
    amount,
    reason: reason.trim(),
    sourceType: "manual",
    awardedBy: session.sub,
  });
  if (!result) return { ok: false, error: "Member not found." };

  await audit({
    actor: session,
    action: "xp.award",
    entityType: "User",
    entityId: userId,
    summary: `${amount > 0 ? "+" : ""}${amount} XP — ${reason}`,
  });

  revalidatePath("/admin/members");
  revalidatePath("/leaderboard");
  return {
    ok: true,
    leveledUp: result.leveledUp,
    levelName: result.to.name,
    message: `${amount > 0 ? "+" : ""}${amount} XP recorded.`,
  };
}

export async function toggleBadge(
  userId: string,
  badgeSlug: string,
  grant: boolean,
): Promise<ActionResult> {
  if (!hasDB()) return noDb();
  const session = await assertPermission("xp.award");
  await connectDB();

  if (grant) {
    const badge = await grantBadge(userId, badgeSlug, session.sub);
    if (!badge) return { ok: false, error: "Badge not found." };
    await audit({
      actor: session,
      action: "badge.grant",
      entityType: "User",
      entityId: userId,
      summary: `Awarded ${badge.name}`,
    });
    revalidatePath("/admin/gamification");
    return { ok: true, message: `${badge.name} awarded.` };
  }

  const { Badge } = await import("@/models");
  const badge = await Badge.findOne({ slug: badgeSlug });
  if (!badge) return { ok: false, error: "Badge not found." };
  await revokeBadge(userId, String(badge._id));
  await audit({
    actor: session,
    action: "badge.revoke",
    entityType: "User",
    entityId: userId,
    summary: `Revoked ${badge.name}`,
  });
  revalidatePath("/admin/gamification");
  return { ok: true, message: `${badge.name} revoked.` };
}

export async function recomputeMemberStats(userId: string): Promise<ActionResult> {
  if (!hasDB()) return noDb();
  await assertPermission("xp.award");
  await connectDB();
  await touchStreak(userId);
  revalidatePath("/admin/members");
  return { ok: true, message: "Streak and badges recalculated." };
}

/* ── Departments ───────────────────────────────────────────── */

export async function saveDepartment(input: {
  id?: string;
  name: string;
  description: string;
  color: string;
}): Promise<ActionResult> {
  if (!hasDB()) return noDb();
  const session = await assertPermission("departments.manage");
  await connectDB();

  if (input.id) {
    await Department.findByIdAndUpdate(input.id, {
      name: input.name,
      description: input.description,
      color: input.color,
    });
    await audit({
      actor: session,
      action: "department.update",
      entityId: input.id,
      summary: `Renamed/updated ${input.name}`,
    });
  } else {
    let slug = slugify(input.name);
    if (await Department.exists({ slug })) slug = `${slug}-${randomCode(3).toLowerCase()}`;
    const count = await Department.countDocuments();
    await Department.create({ ...input, slug, order: count });
    await audit({
      actor: session,
      action: "department.create",
      summary: `Created department ${input.name}`,
    });
  }

  revalidatePath("/admin/roles");
  revalidatePath("/about");
  return { ok: true, message: "Department saved." };
}

export async function archiveDepartment(id: string): Promise<ActionResult> {
  if (!hasDB()) return noDb();
  const session = await assertPermission("departments.manage");
  await connectDB();

  const members = await User.countDocuments({ department: id, status: "active" });
  if (members > 0) {
    return {
      ok: false,
      error: `Move its ${members} member${members === 1 ? "" : "s"} out before archiving it.`,
    };
  }

  const dept = await Department.findByIdAndUpdate(id, { archived: true }, { new: true });
  await audit({
    actor: session,
    action: "department.archive",
    entityId: id,
    summary: `Archived ${dept?.name ?? id}`,
  });
  revalidatePath("/admin/roles");
  return { ok: true, message: "Department archived." };
}

/* ── Seasons ───────────────────────────────────────────────── */

export async function createSeason(name: string): Promise<ActionResult> {
  if (!hasDB()) return noDb();
  const session = await assertPermission("seasons.manage");
  if (!name.trim()) return { ok: false, error: "Name the season." };

  await connectDB();
  const season = await startNewSeason(name.trim(), slugify(name));

  await audit({
    actor: session,
    action: "season.start",
    entityId: String(season._id),
    summary: `Started season "${name}" and reset seasonal XP`,
  });

  revalidatePath("/leaderboard");
  revalidatePath("/admin/gamification");
  return {
    ok: true,
    message: `"${name}" started. The old board is archived and seasonal XP is reset — lifetime XP is untouched.`,
  };
}

/* ── Member detail helpers ─────────────────────────────────── */

export async function getMemberLedger(userId: string) {
  if (!hasDB()) return [];
  await assertPermission("members.view");
  await connectDB();
  const rows = await XpLedger.find({ user: userId })
    .sort({ createdAt: -1 })
    .limit(50)
    .populate("awardedBy", "name")
    .lean();
  return JSON.parse(JSON.stringify(rows));
}

export async function getMemberBadges(userId: string) {
  if (!hasDB()) return [];
  await assertPermission("members.view");
  await connectDB();
  const rows = await UserBadge.find({ user: userId }).populate("badge").lean();
  return JSON.parse(JSON.stringify(rows));
}
