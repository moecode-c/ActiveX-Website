"use server";

import mongoose from "mongoose";
import { revalidatePath } from "next/cache";
import { connectDB, hasDB } from "@/lib/db";
import { MagazineIssue } from "@/models";
import { assertPermission, audit } from "@/lib/auth";
import { issueInputSchema, starterPages, type IssueInput } from "@/lib/magazine";
import { issueTemplate } from "@/lib/magazine-templates";
import { randomCode, slugify } from "@/lib/utils";
import type { ActionResult } from "@/app/actions/events";

function noDb(): ActionResult {
  return {
    ok: false,
    error: "The database is not connected yet. Add MONGODB_URI to .env.local to enable this.",
  };
}

async function guard() {
  try {
    return { session: await assertPermission("magazine.manage") };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "You do not have permission to do that." };
  }
}

/** A readable, unique URL for an issue: /magazine/issue-3-the-comeback-issue */
async function uniqueSlug(title: string, issueNumber: number, exceptId?: string) {
  const stem = `issue-${issueNumber}-${slugify(title)}`.replace(/-+$/, "").slice(0, 80) || "issue";
  let slug = stem;
  for (let i = 0; i < 5; i++) {
    const clash = await MagazineIssue.exists({
      slug,
      ...(exceptId ? { _id: { $ne: exceptId } } : {}),
    });
    if (!clash) return slug;
    slug = `${stem}-${randomCode(4).toLowerCase()}`;
  }
  return `${stem}-${Date.now().toString(36)}`;
}

function revalidate(slug?: string) {
  revalidatePath("/admin/magazine");
  revalidatePath("/magazine");
  if (slug) revalidatePath(`/magazine/${slug}`);
}

/**
 * Starts a new draft. With a template key it arrives fully laid out; without
 * one it opens with a cover, contents and feature page.
 */
export async function createIssue(
  title: string,
  templateKey?: string,
): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  if (!hasDB()) return noDb() as { ok: false; error: string };
  const g = await guard();
  if (!g.session) return { ok: false, error: g.error! };

  await connectDB();
  const last = await MagazineIssue.findOne().sort({ issueNumber: -1 }).select("issueNumber").lean();
  const issueNumber = (last?.issueNumber ?? 0) + 1;
  const cleanTitle = title.trim() || `Issue ${issueNumber}`;

  const template = issueTemplate(templateKey);
  const doc = await MagazineIssue.create({
    title: cleanTitle,
    slug: await uniqueSlug(cleanTitle, issueNumber),
    issueNumber,
    pages: template ? template.pages.map((p) => p.make()) : starterPages(),
    ...(template ? { accent: template.accent } : {}),
    author: g.session.sub,
    lastEditedBy: g.session.sub,
  });

  await audit({
    actor: g.session,
    action: "magazine.create",
    entityType: "MagazineIssue",
    entityId: String(doc._id),
    summary: `Started issue ${issueNumber}: "${cleanTitle}"`,
  });

  revalidatePath("/admin/magazine");
  return { ok: true, id: String(doc._id) };
}

export type SaveIssueResult =
  | { ok: true; message: string; updatedAt: string; slug: string }
  | { ok: false; error: string; conflict?: boolean };

/**
 * Saves the whole issue. `baseUpdatedAt` is when the editor last loaded or
 * saved it: if someone else has saved since, nothing is written and the editor
 * is told, rather than one person's work silently replacing the other's.
 */
export async function saveIssue(
  id: string,
  input: IssueInput,
  baseUpdatedAt: string,
): Promise<SaveIssueResult> {
  if (!hasDB()) return noDb() as { ok: false; error: string };
  const g = await guard();
  if (!g.session) return { ok: false, error: g.error! };
  if (!mongoose.Types.ObjectId.isValid(id)) return { ok: false, error: "That issue doesn't exist." };

  const parsed = issueInputSchema.safeParse(input);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return {
      ok: false,
      error: first ? `${first.path.join(" › ") || "Issue"}: ${first.message}` : "Invalid issue.",
    };
  }

  await connectDB();
  const existing = await MagazineIssue.findById(id).select("status slug updatedAt").lean();
  if (!existing) return { ok: false, error: "That issue doesn't exist." };

  const data = parsed.data;
  // A published issue keeps its link; a draft's link follows its title.
  const slug =
    existing.status === "published"
      ? existing.slug
      : await uniqueSlug(data.title, data.issueNumber, id);

  const saved = await MagazineIssue.findOneAndUpdate(
    { _id: id, updatedAt: new Date(baseUpdatedAt) },
    { ...data, slug, lastEditedBy: g.session.sub },
    { new: true, projection: { updatedAt: 1 } },
  ).lean();

  if (!saved) {
    return {
      ok: false,
      conflict: true,
      error: "Someone else saved this issue while you were editing. Reload to see their changes.",
    };
  }

  revalidate(existing.status === "published" ? slug : undefined);
  return { ok: true, message: "Saved.", updatedAt: new Date(saved.updatedAt).toISOString(), slug };
}

export async function setIssueStatus(
  id: string,
  status: "draft" | "published",
): Promise<ActionResult> {
  if (!hasDB()) return noDb();
  const g = await guard();
  if (!g.session) return { ok: false, error: g.error! };
  if (!mongoose.Types.ObjectId.isValid(id)) return { ok: false, error: "That issue doesn't exist." };

  await connectDB();
  const doc = await MagazineIssue.findById(id);
  if (!doc) return { ok: false, error: "That issue doesn't exist." };
  if (status === "published" && !doc.pages?.length) {
    return { ok: false, error: "Add at least one page before publishing." };
  }

  doc.status = status;
  if (status === "published" && !doc.publishedAt) doc.publishedAt = new Date();
  // Publishing isn't an edit: leave updatedAt alone so an open editor's next
  // save isn't mistaken for a clash with someone else's.
  await doc.save({ timestamps: false });

  await audit({
    actor: g.session,
    action: status === "published" ? "magazine.publish" : "magazine.unpublish",
    entityType: "MagazineIssue",
    entityId: id,
    summary: `${status === "published" ? "Published" : "Unpublished"} "${doc.title}"`,
  });

  revalidate(doc.slug);
  return {
    ok: true,
    message: status === "published" ? "Published — it's live on /magazine." : "Back to draft. Readers can't see it now.",
  };
}

export async function deleteIssue(id: string): Promise<ActionResult> {
  if (!hasDB()) return noDb();
  const g = await guard();
  if (!g.session) return { ok: false, error: g.error! };
  if (!mongoose.Types.ObjectId.isValid(id)) return { ok: false, error: "That issue doesn't exist." };

  await connectDB();
  const doc = await MagazineIssue.findByIdAndDelete(id);
  await audit({
    actor: g.session,
    action: "magazine.delete",
    entityType: "MagazineIssue",
    entityId: id,
    summary: `Deleted "${doc?.title ?? id}"`,
  });

  revalidate(doc?.slug);
  return { ok: true, message: "Issue deleted." };
}
