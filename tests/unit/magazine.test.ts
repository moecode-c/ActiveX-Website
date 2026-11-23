import { describe, expect, it } from "vitest";
import {
  BLOCK_TYPES,
  PAGE_TEMPLATES,
  blockSchema,
  duplicatePage,
  issueInputSchema,
  newBlock,
  pageColors,
  pageSchema,
  readableInk,
  spreadsFor,
  starterPages,
} from "@/lib/magazine";
import { roleHas } from "@/lib/constants";

describe("magazine permissions", () => {
  it("is open to every board role and closed to members", () => {
    for (const role of ["co_head", "head", "vice_president", "president", "dev"] as const) {
      expect(roleHas(role, "magazine.manage")).toBe(true);
    }
    expect(roleHas("member", "magazine.manage")).toBe(false);
  });
});

describe("blocks", () => {
  it("makes a valid block of every type", () => {
    for (const { type } of BLOCK_TYPES) {
      const b = newBlock(type);
      expect(b.type).toBe(type);
      expect(blockSchema.safeParse(b).success).toBe(true);
    }
  });

  it("gives every new block its own id", () => {
    expect(newBlock("text").id).not.toBe(newBlock("text").id);
  });

  it("refuses image links that could run script", () => {
    const bad = ["javascript:alert(1)", "data:image/svg+xml,<svg/>", "http://insecure.example/a.jpg"];
    for (const src of bad) {
      expect(blockSchema.safeParse({ ...newBlock("image"), src }).success).toBe(false);
    }
    for (const src of ["", "/api/media/abc123", "https://images.unsplash.com/x.jpg"]) {
      expect(blockSchema.safeParse({ ...newBlock("image"), src }).success).toBe(true);
    }
  });

  it("refuses an unknown block type", () => {
    expect(blockSchema.safeParse({ id: "x", type: "iframe", src: "https://evil" }).success).toBe(false);
  });
});

describe("pages", () => {
  it("every template builds a valid page", () => {
    for (const t of PAGE_TEMPLATES) {
      expect(pageSchema.safeParse(t.make()).success, t.key).toBe(true);
    }
  });

  it("a new issue starts with cover, contents and a feature", () => {
    const pages = starterPages();
    expect(pages).toHaveLength(3);
    expect(pages[0].blocks[0].type).toBe("masthead");
  });

  it("a duplicated page shares no ids with the original", () => {
    const page = PAGE_TEMPLATES.find((t) => t.key === "feature")!.make();
    const copy = duplicatePage(page);
    expect(copy.id).not.toBe(page.id);
    const ids = new Set(page.blocks.map((b) => b.id));
    expect(copy.blocks.some((b) => ids.has(b.id))).toBe(false);
    expect(copy.blocks.map((b) => b.type)).toEqual(page.blocks.map((b) => b.type));
  });

  it("a whole issue validates, and a bad colour doesn't", () => {
    const issue = { title: "Issue one", issueNumber: 1, pages: starterPages() };
    expect(issueInputSchema.safeParse(issue).success).toBe(true);
    expect(issueInputSchema.safeParse({ ...issue, accent: "red" }).success).toBe(false);
    expect(issueInputSchema.safeParse({ ...issue, title: "  " }).success).toBe(false);
  });
});

describe("colours", () => {
  it("picks readable text for a background", () => {
    expect(readableInk("#FFFFFF")).toBe("#0B1033");
    expect(readableInk("#FED501")).toBe("#0B1033");
    expect(readableInk("#0B1033")).toBe("#FFFFFF");
    expect(readableInk("#203FD7")).toBe("#FFFFFF");
  });

  it("resolves custom backgrounds, choosing the ink when none is set", () => {
    expect(pageColors({ background: "custom", customBg: "#000000", customInk: "" })).toEqual({
      bg: "#000000",
      ink: "#FFFFFF",
    });
    expect(pageColors({ background: "blue", customBg: "", customInk: "" }).bg).toBe("#203FD7");
  });
});

describe("spreadsFor", () => {
  it("shows one page at a time on a phone", () => {
    expect(spreadsFor(3, false)).toEqual([[0], [1], [2]]);
  });

  it("puts the cover alone, then facing pairs", () => {
    expect(spreadsFor(4, true)).toEqual([[0], [1, 2], [3]]);
    expect(spreadsFor(5, true)).toEqual([[0], [1, 2], [3, 4]]);
    expect(spreadsFor(0, true)).toEqual([]);
  });
});

describe("free placement", () => {
  it("blocks flow by default and can be placed and tilted", () => {
    const b = newBlock("heading");
    expect(b.pos).toBeNull();
    expect(b.rotate).toBe(0);
    const placed = blockSchema.parse({ ...b, pos: { x: 10, y: 60, w: 40 }, rotate: -8 });
    expect(placed.pos).toEqual({ x: 10, y: 60, w: 40 });
  });

  it("refuses positions far off the page and silly tilts", () => {
    const b = newBlock("heading");
    expect(blockSchema.safeParse({ ...b, pos: { x: 999, y: 0, w: 40 } }).success).toBe(false);
    expect(blockSchema.safeParse({ ...b, pos: { x: 0, y: 0, w: 1 } }).success).toBe(false);
    expect(blockSchema.safeParse({ ...b, rotate: 90 }).success).toBe(false);
  });
});

describe("issue templates", () => {
  it("offers four, each a full valid issue", async () => {
    const { ISSUE_TEMPLATES } = await import("@/lib/magazine-templates");
    expect(ISSUE_TEMPLATES).toHaveLength(4);
    for (const t of ISSUE_TEMPLATES) {
      const pages = t.pages.map((p) => p.make());
      expect(pages.length, t.key).toBeGreaterThanOrEqual(5);
      expect(issueInputSchema.safeParse({ title: t.name, accent: t.accent, pages }).success, t.key).toBe(true);
    }
  });

  it("never puts details in the accent colour on a page of the same colour", async () => {
    const { ISSUE_TEMPLATES } = await import("@/lib/magazine-templates");
    for (const t of ISSUE_TEMPLATES) {
      for (const p of t.pages) {
        const page = p.make();
        const uses = page.blocks.some((b) => ["kicker", "quote", "stat", "qa"].includes(b.type));
        if (uses) expect(pageColors(page).bg.toUpperCase(), `${t.key} / ${p.label}`).not.toBe(t.accent.toUpperCase());
      }
    }
  });

  it("makes fresh ids every time, so two issues from one template don't collide", async () => {
    const { ISSUE_TEMPLATES } = await import("@/lib/magazine-templates");
    const [a, b] = [ISSUE_TEMPLATES[0].pages[0].make(), ISSUE_TEMPLATES[0].pages[0].make()];
    expect(a.id).not.toBe(b.id);
    expect(a.blocks[0].id).not.toBe(b.blocks[0].id);
  });
});
