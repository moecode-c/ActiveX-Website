import mongoose from "mongoose";
import { connectDB, hasDB } from "@/lib/db";
import { MagazineIssue } from "@/models";
import { pageSchema, type IssueSummaryVM, type IssueVM, type MagazinePage } from "@/lib/magazine";

/* Reads for the magazine. Lists never carry the pages — they are most of
   an issue's weight — so the shelf stays a few KB however many issues exist. */

async function db() {
  if (!hasDB()) return false;
  try {
    await connectDB();
    return true;
  } catch {
    return false;
  }
}

function plain<T>(doc: unknown): T {
  return JSON.parse(JSON.stringify(doc)) as T;
}

/** Pages are stored as checked JSON, but re-parse on the way out so an old or
 *  hand-edited document can never hand the renderer a shape it doesn't know. */
function cleanPages(pages: unknown): MagazinePage[] {
  if (!Array.isArray(pages)) return [];
  return pages.flatMap((p) => {
    const r = pageSchema.safeParse(p);
    return r.success ? [r.data] : [];
  });
}

const SUMMARY_PROJECTION = {
  title: 1,
  slug: 1,
  issueNumber: 1,
  description: 1,
  masthead: 1,
  accent: 1,
  coverImage: 1,
  status: 1,
  publishedAt: 1,
  createdAt: 1,
  updatedAt: 1,
  author: 1,
  pageCount: { $size: { $ifNull: ["$pages", []] } },
  // The shelf falls back to the first photo when no cover is set.
  firstPage: { $arrayElemAt: ["$pages", 0] },
};

async function summaries(match: Record<string, unknown>, sort: Record<string, 1 | -1>) {
  const rows = await MagazineIssue.aggregate([
    { $match: match },
    { $sort: sort },
    { $project: SUMMARY_PROJECTION },
    { $lookup: { from: "users", localField: "author", foreignField: "_id", as: "author", pipeline: [{ $project: { name: 1 } }] } },
    { $set: { author: { $arrayElemAt: ["$author", 0] } } },
  ]);
  return plain<(IssueSummaryVM & { firstPage?: unknown })[]>(rows).map(({ firstPage, ...row }) => ({
    ...row,
    coverImage: row.coverImage || coverFrom(firstPage),
  }));
}

function coverFrom(page: unknown): string {
  const [p] = cleanPages([page]);
  if (!p) return "";
  if (p.bgImage) return p.bgImage;
  for (const b of p.blocks) {
    if (b.type === "image" && b.src) return b.src;
    if (b.type === "gallery" && b.images[0]) return b.images[0];
  }
  return "";
}

/* ── Public ────────────────────────────────────────────────── */

export async function getPublishedIssues(): Promise<IssueSummaryVM[]> {
  if (!(await db())) return [];
  return summaries({ status: "published" }, { issueNumber: -1, publishedAt: -1 });
}

export async function getPublishedIssue(slug: string): Promise<IssueVM | null> {
  if (!(await db())) return null;
  const doc = await MagazineIssue.findOne({ slug, status: "published" }).lean();
  if (!doc) return null;
  const issue = plain<IssueVM>(doc);
  return { ...issue, pages: cleanPages(doc.pages) };
}

/* ── Board ─────────────────────────────────────────────────── */

export async function getAdminIssues(): Promise<IssueSummaryVM[]> {
  if (!(await db())) return [];
  return summaries({}, { updatedAt: -1 });
}

export async function getAdminIssue(id: string): Promise<IssueVM | null> {
  if (!mongoose.Types.ObjectId.isValid(id)) return null;
  if (!(await db())) return null;
  const doc = await MagazineIssue.findById(id).populate("author", "name").lean();
  if (!doc) return null;
  const issue = plain<IssueVM>(doc);
  return { ...issue, pages: cleanPages(doc.pages) };
}
