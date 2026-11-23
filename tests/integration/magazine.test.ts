import { describe, expect, it } from "vitest";
import { createIssue, deleteIssue, saveIssue, setIssueStatus } from "@/app/actions/magazine";
import { getAdminIssue, getPublishedIssue, getPublishedIssues } from "@/lib/magazine-queries";
import { MagazineIssue } from "@/models";
import { newBlock } from "@/lib/magazine";
import { makeUser, signInAs } from "./helpers";

async function boardMember() {
  const u = await makeUser({ role: "co_head" });
  await signInAs(u);
  return u;
}

async function newIssue(title = "The comeback issue") {
  const res = await createIssue(title);
  if (!res.ok) throw new Error(res.error);
  const issue = await getAdminIssue(res.id);
  return issue!;
}

describe("magazine access", () => {
  it("refuses members", async () => {
    await signInAs(await makeUser({ role: "member" }));
    expect(await createIssue("Nope")).toMatchObject({ ok: false });
  });

  it("refuses visitors", async () => {
    expect(await createIssue("Nope")).toMatchObject({ ok: false });
  });
});

describe("making an issue", () => {
  it("starts a draft with starter pages and the next issue number", async () => {
    await boardMember();
    const first = await newIssue("First");
    const second = await newIssue("Second");
    expect(first.status).toBe("draft");
    expect(first.pages).toHaveLength(3);
    expect(second.issueNumber).toBe(first.issueNumber + 1);
    expect(second.slug).toBe("issue-2-second");
  });

  it("saves edits and moves a draft's link with its title", async () => {
    await boardMember();
    const issue = await newIssue();
    const pages = [{ ...issue.pages[0], blocks: [...issue.pages[0].blocks, newBlock("quote")] }];
    const res = await saveIssue(issue._id, { ...issue, title: "Renamed", pages }, issue.updatedAt);
    expect(res).toMatchObject({ ok: true, slug: "issue-1-renamed" });

    const saved = await getAdminIssue(issue._id);
    expect(saved!.title).toBe("Renamed");
    expect(saved!.pages[0].blocks.at(-1)!.type).toBe("quote");
  });

  it("rejects a page with a script link", async () => {
    await boardMember();
    const issue = await newIssue();
    const evil = { ...newBlock("image"), src: "javascript:alert(1)" };
    const pages = [{ ...issue.pages[0], blocks: [evil] }];
    expect(await saveIssue(issue._id, { ...issue, pages }, issue.updatedAt)).toMatchObject({ ok: false });
  });

  it("won't overwrite a save someone else made in between", async () => {
    await boardMember();
    const issue = await newIssue();
    const mine = await saveIssue(issue._id, { ...issue, title: "Mine" }, issue.updatedAt);
    expect(mine.ok).toBe(true);
    // A second editor still holding the original version.
    const theirs = await saveIssue(issue._id, { ...issue, title: "Theirs" }, issue.updatedAt);
    expect(theirs).toMatchObject({ ok: false, conflict: true });
    expect((await getAdminIssue(issue._id))!.title).toBe("Mine");
  });
});

describe("publishing", () => {
  it("only published issues reach readers, and the link stays put once live", async () => {
    await boardMember();
    const issue = await newIssue("Live one");
    expect(await getPublishedIssues()).toHaveLength(0);
    expect(await getPublishedIssue(issue.slug)).toBeNull();

    expect(await setIssueStatus(issue._id, "published")).toMatchObject({ ok: true });
    const shelf = await getPublishedIssues();
    expect(shelf).toHaveLength(1);
    expect(shelf[0]).toMatchObject({ title: "Live one", pageCount: 3 });
    expect(shelf[0]).not.toHaveProperty("pages");
    expect((await getPublishedIssue(issue.slug))!.pages).toHaveLength(3);

    // Publishing doesn't count as an edit, so an open editor can still save.
    const res = await saveIssue(issue._id, { ...issue, title: "Retitled" }, issue.updatedAt);
    expect(res).toMatchObject({ ok: true, slug: issue.slug });
  });

  it("won't publish an empty issue", async () => {
    await boardMember();
    const issue = await newIssue();
    await saveIssue(issue._id, { ...issue, pages: [] }, issue.updatedAt);
    expect(await setIssueStatus(issue._id, "published")).toMatchObject({ ok: false });
  });

  it("unpublishing and deleting take it off the shelf", async () => {
    await boardMember();
    const issue = await newIssue();
    await setIssueStatus(issue._id, "published");
    await setIssueStatus(issue._id, "draft");
    expect(await getPublishedIssues()).toHaveLength(0);
    await deleteIssue(issue._id);
    expect(await MagazineIssue.countDocuments()).toBe(0);
  });
});

describe("starting from a template", () => {
  it("lays out every page and takes the template's colour", async () => {
    await boardMember();
    const res = await createIssue("Cup final", "matchday");
    if (!res.ok) throw new Error(res.error);
    const issue = await getAdminIssue(res.id);
    expect(issue!.pages).toHaveLength(6);
    expect(issue!.accent).toBe("#FED501");
    expect(issue!.pages[0].blocks.some((b) => b.pos)).toBe(true);
  });

  it("falls back to the simple starter for an unknown template", async () => {
    await boardMember();
    const res = await createIssue("Odd", "nope");
    if (!res.ok) throw new Error(res.error);
    expect((await getAdminIssue(res.id))!.pages).toHaveLength(3);
  });
});
