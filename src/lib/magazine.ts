import { z } from "zod";

/* ──────────────────────────────────────────────────────────────
   The magazine, as data.

   An issue is a list of pages; a page is a style plus a list of
   blocks. Nothing here is tied to a department or a fixed layout:
   editors start a page from a template, then add, remove, restyle
   and reorder whatever they like.

   It is all plain JSON, so a whole issue's text is a few KB. The
   only heavy things are photos, and those are compressed before
   upload and lazy-loaded by the reader.

   Shared by the editor (client), the actions (server) and the reader.
   ────────────────────────────────────────────────────────────── */

export const MAX_PAGES = 60;
export const MAX_BLOCKS_PER_PAGE = 30;
const MAX_TEXT = 8000;

/* ── Style vocabulary ──────────────────────────────────────── */

export const PAGE_BACKGROUNDS = [
  { key: "paper", label: "Paper", bg: "#F7F5EF", ink: "#0B1033" },
  { key: "white", label: "White", bg: "#FFFFFF", ink: "#0B1033" },
  { key: "ink", label: "Ink", bg: "#0B1033", ink: "#FFFFFF" },
  { key: "blue", label: "Blue", bg: "#203FD7", ink: "#FFFFFF" },
  { key: "yellow", label: "Yellow", bg: "#FED501", ink: "#0B1033" },
  { key: "custom", label: "Custom", bg: "", ink: "" },
] as const;
export type PageBackground = (typeof PAGE_BACKGROUNDS)[number]["key"];

export const HEADING_SIZES = ["sm", "md", "lg", "xl"] as const;
export const ALIGNS = ["left", "center", "right"] as const;
export const IMAGE_SHAPES = ["wide", "square", "tall", "natural"] as const;
export const FONTS = ["display", "serif", "sans"] as const;

/* ── Blocks ────────────────────────────────────────────────── */

const id = z.string().min(1).max(40);
const text = (max = MAX_TEXT) => z.string().max(max).default("");
/** Images are our own /api/media URLs or a plain https link — never javascript: or data:. */
const imageUrl = z
  .string()
  .max(600)
  .refine((v) => v === "" || v.startsWith("/api/media/") || /^https:\/\//.test(v), "Bad image link")
  .default("");
const align = z.enum(ALIGNS).default("left");
/** Full width across the page's columns, or one column. */
const span = z.enum(["full", "column"]).default("full");

/**
 * Where a block sits when it has been dragged off the flow. Every number is in
 * page-widths (cqw): x/y/w of 50 means half the page's width. Measuring y in
 * widths too means a placed block lands in the same spot at every page size.
 * A page is 135 wide-units tall.
 */
export const PAGE_HEIGHT = 135;
const pos = z
  .object({
    x: z.number().min(-50).max(150),
    y: z.number().min(-50).max(PAGE_HEIGHT + 50),
    w: z.number().min(5).max(150),
  })
  .nullable()
  .default(null);

const base = {
  id,
  span,
  align,
  pos,
  /** Degrees. A tilted sticker or photo is half of what makes a page look made. */
  rotate: z.number().min(-45).max(45).default(0),
};

export const blockSchema = z.discriminatedUnion("type", [
  z.object({
    ...base,
    type: z.literal("masthead"),
    name: text(80),
    tagline: text(160),
  }),
  z.object({ ...base, type: z.literal("kicker"), text: text(80) }),
  z.object({
    ...base,
    type: z.literal("heading"),
    text: text(240),
    size: z.enum(HEADING_SIZES).default("lg"),
    font: z.enum(FONTS).default("display"),
  }),
  z.object({
    ...base,
    type: z.literal("text"),
    body: text(),
    dropCap: z.boolean().default(false),
    font: z.enum(FONTS).default("serif"),
    columns: z.union([z.literal(1), z.literal(2), z.literal(3)]).default(1),
  }),
  z.object({
    ...base,
    type: z.literal("image"),
    src: imageUrl,
    alt: text(200),
    caption: text(300),
    shape: z.enum(IMAGE_SHAPES).default("wide"),
  }),
  z.object({
    ...base,
    type: z.literal("gallery"),
    images: z.array(imageUrl).max(12).default([]),
    caption: text(300),
  }),
  z.object({
    ...base,
    type: z.literal("quote"),
    text: text(600),
    by: text(120),
  }),
  z.object({
    ...base,
    type: z.literal("qa"),
    items: z.array(z.object({ q: text(400), a: text(2000) })).max(20).default([]),
  }),
  z.object({
    ...base,
    type: z.literal("stat"),
    value: text(24),
    label: text(120),
  }),
  z.object({ ...base, type: z.literal("divider") }),
  z.object({
    ...base,
    type: z.literal("spacer"),
    size: z.enum(["sm", "md", "lg"]).default("md"),
  }),
]);

export type Block = z.infer<typeof blockSchema>;
export type BlockType = Block["type"];

export const BLOCK_TYPES: { type: BlockType; label: string; hint: string }[] = [
  { type: "masthead", label: "Masthead", hint: "The magazine's name, issue number and date" },
  { type: "kicker", label: "Kicker", hint: "A small label above a headline" },
  { type: "heading", label: "Headline", hint: "Any size, any font" },
  { type: "text", label: "Text", hint: "Paragraphs, with an optional drop cap" },
  { type: "image", label: "Photo", hint: "One photo with a caption" },
  { type: "gallery", label: "Gallery", hint: "Several photos in a grid" },
  { type: "quote", label: "Pull quote", hint: "A big quote with who said it" },
  { type: "qa", label: "Q&A", hint: "Interview questions and answers" },
  { type: "stat", label: "Big number", hint: "A score, a record, a count" },
  { type: "divider", label: "Divider", hint: "A rule across the page" },
  { type: "spacer", label: "Space", hint: "Breathing room" },
];

/* ── Pages and issues ──────────────────────────────────────── */

const hex = z
  .string()
  .regex(/^#[0-9a-fA-F]{6}$/, "Use a colour like #203FD7")
  .or(z.literal(""))
  .default("");

export const pageSchema = z.object({
  id,
  background: z.enum(PAGE_BACKGROUNDS.map((b) => b.key) as [PageBackground, ...PageBackground[]]).default("paper"),
  customBg: hex,
  customInk: hex,
  bgImage: imageUrl,
  /** 0–90: how much the background photo is darkened so text stays readable. */
  bgDim: z.number().int().min(0).max(90).default(40),
  columns: z.union([z.literal(1), z.literal(2), z.literal(3)]).default(1),
  /** Push the blocks to the bottom of the page — the classic cover layout. */
  valign: z.enum(["top", "center", "bottom"]).default("top"),
  blocks: z.array(blockSchema).max(MAX_BLOCKS_PER_PAGE).default([]),
});

export type MagazinePage = z.infer<typeof pageSchema>;

export const issueInputSchema = z.object({
  title: z.string().trim().min(1, "Give the issue a title.").max(120),
  issueNumber: z.number().int().min(0).max(9999).default(1),
  description: text(400),
  masthead: z.string().trim().max(60).default("ActiveX Magazine"),
  accent: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#FED501"),
  coverImage: imageUrl,
  pages: z.array(pageSchema).max(MAX_PAGES).default([]),
});

export type IssueInput = z.infer<typeof issueInputSchema>;

export const ISSUE_STATUSES = ["draft", "published"] as const;
export type IssueStatus = (typeof ISSUE_STATUSES)[number];

/** What the editor and the reader are handed. */
export interface IssueVM extends IssueInput {
  _id: string;
  slug: string;
  status: IssueStatus;
  publishedAt: string | null;
  updatedAt: string;
  createdAt: string;
  author?: { name: string } | null;
}

/** The list views never need the pages, which is most of the payload. */
export type IssueSummaryVM = Omit<IssueVM, "pages"> & { pageCount: number };

/* ── Building blocks ───────────────────────────────────────── */

export function newId(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}

export function newBlock(type: BlockType): Block {
  // Parsing fills every default, so a new block is always valid.
  return blockSchema.parse({ id: newId(), type, ...STARTER_CONTENT[type] });
}

const STARTER_CONTENT: Record<BlockType, Record<string, unknown>> = {
  masthead: { name: "", tagline: "", align: "center" },
  kicker: { text: "Feature" },
  heading: { text: "Your headline here" },
  text: { body: "Start writing. Leave an empty line between paragraphs." },
  image: {},
  gallery: {},
  quote: { text: "A line worth printing big.", by: "" },
  qa: { items: [{ q: "First question?", a: "The answer." }] },
  stat: { value: "12", label: "What the number means" },
  divider: {},
  spacer: {},
};

export function newPage(over: Partial<MagazinePage> = {}): MagazinePage {
  return pageSchema.parse({ id: newId(), ...over });
}

/** Copy a page with fresh ids, so the copy can be edited on its own. */
export function duplicatePage(page: MagazinePage): MagazinePage {
  return { ...page, id: newId(), blocks: page.blocks.map((b) => ({ ...b, id: newId() })) };
}

/* ── Page templates: starting points, not cages ────────────── */

export const PAGE_TEMPLATES: { key: string; label: string; hint: string; make: () => MagazinePage }[] = [
  {
    key: "cover",
    label: "Cover",
    hint: "Masthead, full-bleed photo, cover lines",
    make: () =>
      newPage({
        background: "ink",
        valign: "bottom",
        bgDim: 35,
        blocks: [
          block("masthead", { align: "center" }),
          block("spacer", { size: "lg" }),
          block("heading", { text: "The comeback issue", size: "xl" }),
          block("text", {
            body: "Three lines that make people open it.\nThe big story inside.\nOne more reason to read.",
            font: "sans",
          }),
        ],
      }),
  },
  {
    key: "contents",
    label: "Contents",
    hint: "What's inside, page by page",
    make: () =>
      newPage({
        blocks: [
          block("kicker", { text: "Inside" }),
          block("heading", { text: "Contents", size: "lg" }),
          block("divider"),
          block("text", {
            body: "04 — The big feature\n08 — Photo essay\n12 — Interview\n16 — Results",
            font: "sans",
          }),
        ],
      }),
  },
  {
    key: "feature",
    label: "Feature",
    hint: "Headline, standfirst, drop cap, pull quote",
    make: () =>
      newPage({
        columns: 2,
        blocks: [
          block("kicker", { text: "Feature" }),
          block("heading", { text: "A headline that earns the page", size: "xl" }),
          block("text", { body: "A one-paragraph standfirst that tells the reader why this matters.", font: "sans" }),
          block("image", { shape: "wide" }),
          block("text", {
            span: "column",
            dropCap: true,
            body: "Start the story here. Leave an empty line between paragraphs.\n\nThe second paragraph flows on.",
          }),
          block("quote", { span: "column", text: "The line from the story you want people to remember." }),
        ],
      }),
  },
  {
    key: "photo",
    label: "Photo essay",
    hint: "Big photos with short captions",
    make: () =>
      newPage({
        background: "ink",
        blocks: [
          block("kicker", { text: "Photo essay" }),
          block("heading", { text: "Matchday, frame by frame", size: "lg" }),
          block("image", { shape: "wide" }),
          block("gallery", {}),
        ],
      }),
  },
  {
    key: "interview",
    label: "Interview",
    hint: "Portrait, intro and Q&A",
    make: () =>
      newPage({
        columns: 2,
        blocks: [
          block("kicker", { text: "Interview" }),
          block("heading", { text: "Five minutes with…", size: "lg" }),
          block("image", { span: "column", shape: "tall" }),
          block("text", { span: "column", body: "A short intro: who they are and why we asked." }),
          block("qa", {
            items: [
              { q: "How did you start?", a: "" },
              { q: "Best moment this season?", a: "" },
            ],
          }),
        ],
      }),
  },
  {
    key: "numbers",
    label: "By the numbers",
    hint: "Big stats on a bold background",
    make: () =>
      newPage({
        background: "blue",
        columns: 2,
        valign: "center",
        blocks: [
          block("heading", { text: "The season in numbers", size: "lg" }),
          block("stat", { span: "column", value: "40", label: "Members on the pitch" }),
          block("stat", { span: "column", value: "16", label: "Sessions run" }),
          block("stat", { span: "column", value: "3", label: "Trophies" }),
          block("stat", { span: "column", value: "1", label: "Comeback" }),
        ],
      }),
  },
  {
    key: "quote",
    label: "Quote page",
    hint: "One big quote, full page",
    make: () =>
      newPage({
        background: "yellow",
        valign: "center",
        blocks: [block("quote", { text: "Line up again.", by: "ActiveX", align: "center" })],
      }),
  },
  { key: "blank", label: "Blank", hint: "Start from nothing", make: () => newPage() },
];

function block(type: BlockType, over: Record<string, unknown> = {}): Block {
  return blockSchema.parse({ ...newBlock(type), ...over });
}

/** What a brand-new issue starts with. */
export function starterPages(): MagazinePage[] {
  return ["cover", "contents", "feature"].map((k) => PAGE_TEMPLATES.find((t) => t.key === k)!.make());
}

/* ── Colours ───────────────────────────────────────────────── */

/** The page's background and text colours, resolved. */
export function pageColors(page: Pick<MagazinePage, "background" | "customBg" | "customInk">) {
  if (page.background === "custom") {
    const bg = page.customBg || "#FFFFFF";
    return { bg, ink: page.customInk || readableInk(bg) };
  }
  const preset = PAGE_BACKGROUNDS.find((b) => b.key === page.background) ?? PAGE_BACKGROUNDS[0];
  return { bg: preset.bg, ink: preset.ink };
}

/** Navy or white, whichever reads on `hex`. */
export function readableInk(hex: string): string {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) return "#0B1033";
  const n = parseInt(m[1], 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return lum > 0.4 ? "#0B1033" : "#FFFFFF";
}

/** The first photo in an issue, for its shelf card when no cover is set. */
export function firstImage(pages: MagazinePage[]): string {
  for (const p of pages) {
    if (p.bgImage) return p.bgImage;
    for (const b of p.blocks) {
      if (b.type === "image" && b.src) return b.src;
      if (b.type === "gallery" && b.images[0]) return b.images[0];
    }
  }
  return "";
}

/**
 * Page indexes grouped into what the reader shows at once: single pages on a
 * phone; on a wide screen the cover alone, then facing pairs, like print.
 */
export function spreadsFor(count: number, wide: boolean): number[][] {
  if (!wide) return Array.from({ length: count }, (_, i) => [i]);
  const out: number[][] = count ? [[0]] : [];
  for (let i = 1; i < count; i += 2) out.push(i + 1 < count ? [i, i + 1] : [i]);
  return out;
}
