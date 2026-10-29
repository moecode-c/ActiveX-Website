"use server";

import { revalidatePath } from "next/cache";
import { connectDB, hasDB } from "@/lib/db";
import { Announcement, AnnouncementRead, Settings, Sponsor } from "@/models";
import { assertPermission, audit, getSession } from "@/lib/auth";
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
