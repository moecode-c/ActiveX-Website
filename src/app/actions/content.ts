"use server";

import { revalidatePath } from "next/cache";
import { connectDB, hasDB } from "@/lib/db";
import { Announcement, AnnouncementRead, Badge, Settings, Sponsor, UserBadge } from "@/models";
import { assertPermission, audit, getSession } from "@/lib/auth";
import { BADGE_METRICS, RARITIES, type Rarity } from "@/lib/constants";
import { randomCode, slugify } from "@/lib/utils";
import type { ActionResult } from "@/app/actions/events";

function noDb(): ActionResult {
  return {
    ok: false,
    error: "The database is not connected yet. Add MONGODB_URI to .env.local to enable this.",
  };
}

/* ── Announcements ─────────────────────────────────────────── */

export interface AnnouncementInput {
  id?: string;
  title: string;
  body: string;
  image?: string;
  audience: "club" | "departments";
  departments: string[];
  pinned: boolean;
  publishAt?: string;
  expiresAt?: string;
}

export async function saveAnnouncement(input: AnnouncementInput): Promise<ActionResult> {
  if (!hasDB()) return noDb();
  const session = await assertPermission("announcements.manage");
  if (!input.title.trim() || !input.body.trim()) {
    return { ok: false, error: "A title and a message are both required." };
  }
  if (input.audience === "departments" && !input.departments.length) {
    return { ok: false, error: "Pick at least one department, or post club-wide." };
  }

  await connectDB();
  const doc = {
    title: input.title.trim(),
    body: input.body.trim(),
    image: input.image ?? "",
    audience: input.audience,
    departments: input.audience === "departments" ? input.departments : [],
    pinned: input.pinned,
    publishAt: input.publishAt ? new Date(input.publishAt) : new Date(),
    expiresAt: input.expiresAt ? new Date(input.expiresAt) : null,
  };

  if (input.id) {
    await Announcement.findByIdAndUpdate(input.id, doc);
  } else {
    await Announcement.create({ ...doc, author: session.sub });
  }

  await audit({
    actor: session,
    action: input.id ? "announcement.update" : "announcement.create",
    entityType: "Announcement",
    entityId: input.id,
    summary: `${input.id ? "Updated" : "Posted"} "${input.title}"`,
  });

  revalidatePath("/admin/announcements");
  revalidatePath("/dashboard");
  return { ok: true, message: input.id ? "Announcement updated." : "Announcement posted." };
}

export async function deleteAnnouncement(id: string): Promise<ActionResult> {
  if (!hasDB()) return noDb();
  const session = await assertPermission("announcements.manage");
  await connectDB();
  const doc = await Announcement.findByIdAndDelete(id);
  await AnnouncementRead.deleteMany({ announcement: id });
  await audit({
    actor: session,
    action: "announcement.delete",
    entityId: id,
    summary: `Deleted "${doc?.title ?? id}"`,
  });
  revalidatePath("/admin/announcements");
  return { ok: true, message: "Announcement deleted." };
}

export async function togglePin(id: string, pinned: boolean): Promise<ActionResult> {
  if (!hasDB()) return noDb();
  await assertPermission("announcements.manage");
  await connectDB();
  await Announcement.findByIdAndUpdate(id, { pinned });
  revalidatePath("/admin/announcements");
  revalidatePath("/dashboard");
  return { ok: true, message: pinned ? "Pinned." : "Unpinned." };
}

export async function markAnnouncementRead(id: string): Promise<ActionResult> {
  if (!hasDB()) return { ok: true };
  const session = await getSession();
  if (!session) return { ok: false, error: "Not signed in." };
  await connectDB();
  await AnnouncementRead.findOneAndUpdate(
    { announcement: id, user: session.sub },
    { readAt: new Date() },
    { upsert: true },
  );
  return { ok: true };
}

export async function getAnnouncementReaders(id: string) {
  if (!hasDB()) return [];
  await assertPermission("announcements.manage");
  await connectDB();
  const rows = await AnnouncementRead.find({ announcement: id })
    .populate("user", "name avatar")
    .sort({ readAt: -1 })
    .lean();
  return JSON.parse(JSON.stringify(rows));
}

/* ── Sponsors ──────────────────────────────────────────────── */

export interface SponsorInput {
  id?: string;
  name: string;
  tier: string;
  url?: string;
  logo?: string;
  description?: string;
  contactName?: string;
  contactPhone?: string;
  contractStart?: string;
  contractEnd?: string;
  offerCode?: string;
  offerDescription?: string;
  membersOnlyOffer?: boolean;
  active?: boolean;
  order?: number;
}

export async function saveSponsor(input: SponsorInput): Promise<ActionResult> {
  if (!hasDB()) return noDb();
  const session = await assertPermission("sponsors.manage");
  if (!input.name.trim()) return { ok: false, error: "Name the sponsor." };

  await connectDB();
  const doc = {
    name: input.name.trim(),
    tier: input.tier,
    url: input.url ?? "",
    logo: input.logo ?? "",
    description: input.description ?? "",
    contactName: input.contactName ?? "",
    contactPhone: input.contactPhone ?? "",
    contractStart: input.contractStart ? new Date(input.contractStart) : null,
    contractEnd: input.contractEnd ? new Date(input.contractEnd) : null,
    offerCode: input.offerCode ?? "",
    offerDescription: input.offerDescription ?? "",
    membersOnlyOffer: input.membersOnlyOffer ?? true,
    active: input.active ?? true,
    order: input.order ?? 0,
  };

  if (input.id) {
    await Sponsor.findByIdAndUpdate(input.id, doc);
  } else {
    let slug = slugify(input.name);
    if (await Sponsor.exists({ slug })) slug = `${slug}-${randomCode(3).toLowerCase()}`;
    await Sponsor.create({ ...doc, slug });
  }

  await audit({
    actor: session,
    action: input.id ? "sponsor.update" : "sponsor.create",
    entityType: "Sponsor",
    entityId: input.id,
    summary: `${input.id ? "Updated" : "Added"} sponsor ${input.name}`,
  });

  revalidatePath("/admin/sponsors");
  revalidatePath("/sponsors");
  return { ok: true, message: "Sponsor saved." };
}

export async function deleteSponsor(id: string): Promise<ActionResult> {
  if (!hasDB()) return noDb();
  const session = await assertPermission("sponsors.manage");
  await connectDB();
  const doc = await Sponsor.findByIdAndDelete(id);
  await audit({
    actor: session,
    action: "sponsor.delete",
    entityId: id,
    summary: `Removed sponsor ${doc?.name ?? id}`,
  });
  revalidatePath("/admin/sponsors");
  revalidatePath("/sponsors");
  return { ok: true, message: "Sponsor removed." };
}

export async function trackSponsorClick(id: string) {
  if (!hasDB()) return;
  await connectDB();
  await Sponsor.findByIdAndUpdate(id, { $inc: { clicks: 1 } });
}

/* ── Settings ──────────────────────────────────────────────── */

export async function saveSettings(patch: Record<string, unknown>): Promise<ActionResult> {
  if (!hasDB()) return noDb();
  const session = await assertPermission("settings.manage");

  /* The club name is the one setting with no sensible blank: it is the site
     title, so the form marks it required and this is what makes that true. */
  if ("clubName" in patch && !String(patch.clubName ?? "").trim()) {
    return { ok: false, error: "The club needs a name." };
  }

  await connectDB();
  await Settings.findOneAndUpdate({ key: "global" }, patch, { upsert: true });
  await audit({
    actor: session,
    action: "settings.update",
    summary: `Updated club settings`,
    after: patch,
  });
  revalidatePath("/", "layout");
  return { ok: true, message: "Settings saved." };
}

export async function saveXpRules(
  rules: Record<string, number>,
  levels: { key: string; name: string; minXp: number; color: string }[],
): Promise<ActionResult> {
  if (!hasDB()) return noDb();
  const session = await assertPermission("xp.rules");

  const sorted = [...levels].sort((a, b) => a.minXp - b.minXp);
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i].minXp === sorted[i - 1].minXp) {
      return { ok: false, error: "Two levels share the same XP threshold." };
    }
  }

  await connectDB();
  await Settings.findOneAndUpdate(
    { key: "global" },
    { xpRules: rules, levels: sorted },
    { upsert: true },
  );
  await audit({
    actor: session,
    action: "xp.rules",
    summary: "Updated XP rules and level thresholds",
    after: { rules, levels: sorted },
  });

  revalidatePath("/admin/gamification");
  revalidatePath("/leaderboard");
  return { ok: true, message: "XP rules saved. New awards use these values." };
}

/* ── Badges ────────────────────────────────────────────────── */

export interface BadgeInput {
  id?: string;
  name: string;
  description: string;
  icon: string;
  rarity: string;
  /** null — or left off — means the badge is awarded by hand. */
  condition?: { metric: string; gte: number } | null;
}

export async function saveBadge(input: BadgeInput): Promise<ActionResult> {
  if (!hasDB()) return noDb();
  const session = await assertPermission("badges.manage");

  const name = input.name.trim();
  if (!name) return { ok: false, error: "Name the badge." };
  if (!input.description.trim()) {
    return { ok: false, error: "Say what it takes to earn it — members read this." };
  }
  if (!RARITIES.includes(input.rarity as Rarity)) {
    return { ok: false, error: "Pick a rarity." };
  }

  let condition: { metric: string; gte: number } | null = null;
  if (input.condition) {
    // A condition on a metric nothing measures would never fire, and the badge
    // would sit there looking earnable forever.
    if (!BADGE_METRICS.some((m) => m.key === input.condition!.metric)) {
      return { ok: false, error: "That metric is not one the platform measures." };
    }
    if (!Number.isFinite(input.condition.gte) || input.condition.gte < 1) {
      return { ok: false, error: "The threshold has to be at least 1." };
    }
    condition = { metric: input.condition.metric, gte: Math.round(input.condition.gte) };
  }

  await connectDB();
  const doc = {
    name,
    description: input.description.trim(),
    icon: input.icon.trim() || "Award",
    rarity: input.rarity,
    condition,
  };

  if (input.id) {
    // The slug stays put: grants, the seed and awardBadge() all go by it.
    const updated = await Badge.findByIdAndUpdate(input.id, doc, { new: true });
    if (!updated) return { ok: false, error: "Badge not found." };
  } else {
    let slug = slugify(name);
    if (await Badge.exists({ slug })) slug = `${slug}-${randomCode(3).toLowerCase()}`;
    const last = await Badge.findOne().sort({ order: -1 }).select("order").lean();
    await Badge.create({ ...doc, slug, order: (last?.order ?? 0) + 1 });
  }

  await audit({
    actor: session,
    action: input.id ? "badge.update" : "badge.create",
    entityType: "Badge",
    entityId: input.id,
    summary: `${input.id ? "Edited" : "Created"} badge ${name}`,
    after: doc,
  });

  revalidatePath("/admin/gamification");
  revalidatePath("/dashboard/progress");
  revalidatePath("/");
  return {
    ok: true,
    message: condition
      ? "Badge saved. Members earn it the next time their activity is checked."
      : "Badge saved.",
  };
}

export async function deleteBadge(id: string): Promise<ActionResult> {
  if (!hasDB()) return noDb();
  const session = await assertPermission("badges.manage");
  await connectDB();

  const badge = await Badge.findById(id);
  if (!badge) return { ok: false, error: "Badge not found." };

  // The grants go with it. Leaving them behind would put rows on member
  // profiles pointing at a badge that no longer exists.
  const { deletedCount } = await UserBadge.deleteMany({ badge: badge._id });
  await badge.deleteOne();

  await audit({
    actor: session,
    action: "badge.delete",
    entityType: "Badge",
    entityId: id,
    summary: `Deleted badge ${badge.name}, taking ${deletedCount} award${deletedCount === 1 ? "" : "s"} with it`,
    before: { slug: badge.slug, name: badge.name, holders: deletedCount },
  });

  revalidatePath("/admin/gamification");
  revalidatePath("/dashboard/progress");
  revalidatePath("/");
  return {
    ok: true,
    message: deletedCount
      ? `Badge deleted, along with ${deletedCount} award${deletedCount === 1 ? "" : "s"}.`
      : "Badge deleted.",
  };
}
