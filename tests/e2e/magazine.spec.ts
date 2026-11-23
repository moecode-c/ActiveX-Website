import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Browser, type Page } from "@playwright/test";
import { STATE, watchForErrors } from "./helpers";

/*
 * The magazine, end to end: a board member builds an issue from a template,
 * edits and drags things on its pages, publishes it, and a reader turns its
 * pages by hand. Each test makes its own issue, so they run in any order.
 */

const editCanvas = (page: Page) => page.locator("article[data-mode=edit]");

/** Titles unique to this run, so repeats and retries never find each other's issues. */
const unique = (title: string) => `${title} ${Math.random().toString(36).slice(2, 7)}`;
const book = (page: Page) => page.getByRole("region", { name: /Magazine pages/ });

/** Creates an issue from a template through the real UI; returns its editor URL. */
async function createIssue(page: Page, title: string, template = /Matchday/) {
  await page.goto("/admin/magazine");
  await page.getByRole("button", { name: "New issue" }).first().click();
  await page.getByRole("radio", { name: template }).click();
  await page.getByPlaceholder("The comeback issue").fill(title);
  await page.getByRole("button", { name: "Create and edit" }).click();
  await expect(page).toHaveURL(/\/admin\/magazine\/[a-f0-9]{24}$/, { timeout: 20_000 });
  await expect(editCanvas(page)).toBeVisible();
  return page.url();
}

async function waitForSave(page: Page) {
  await expect(page.getByText("All changes saved")).toBeVisible({ timeout: 15_000 });
}

/** Builds and publishes an issue as the Admin Dev in a context of its own; returns its public path. */
async function publishedIssue(browser: Browser, title: string): Promise<string> {
  const ctx = await browser.newContext({ storageState: STATE.dev, viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  await createIssue(page, title);
  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await expect(page.getByText(/Published/).first()).toBeVisible();
  const href = await page.getByRole("link", { name: "View live" }).getAttribute("href");
  await ctx.close();
  expect(href).toMatch(/^\/magazine\/issue-\d+-/);
  return href!;
}

/** Drags across the magazine from one side towards the other, like a hand. */
async function dragPage(page: Page, from: number, to: number) {
  await expect(book(page)).toBeVisible();
  const box = (await book(page).boundingBox())!;
  const y = box.y + box.height / 2;
  await page.mouse.move(box.x + box.width * from, y);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * to, y, { steps: 12 });
  await page.mouse.up();
}

test.describe("who can make the magazine", () => {
  test("a member is turned away from the editor", async ({ browser }) => {
    const ctx = await browser.newContext({ storageState: STATE.member });
    const page = await ctx.newPage();
    await page.goto("/admin/magazine");
    await expect(page).toHaveURL(/\/dashboard\?error=forbidden/);
    await ctx.close();
  });

  test("a visitor can open the shelf without logging in", async ({ page }) => {
    const res = await page.goto("/magazine");
    expect(res?.status()).toBe(200);
    await expect(page.getByRole("heading", { name: "Magazine", level: 1 })).toBeVisible();
  });
});

test.describe("building an issue", () => {
  test.use({ storageState: STATE.dev });

  test("a template lays out every page and edits save themselves", async ({ page }) => {
    const errors = watchForErrors(page);
    const url = await createIssue(page, unique("E2E template issue"));

    // Matchday comes with six pages.
    await expect(page.getByRole("button", { name: /^Page \d+$/ })).toHaveCount(6);

    // Click a headline on the page, edit it in the panel, and watch the page follow.
    await editCanvas(page).getByText("Final whistle").click();
    const headline = page.getByRole("textbox", { name: /^Headline/ });
    await expect(headline).toHaveValue("Final whistle");
    await headline.fill("Cup final special");
    await expect(editCanvas(page).getByText("Cup final special")).toBeVisible();
    await waitForSave(page);

    // It survives a reload.
    await page.goto(url);
    await expect(editCanvas(page).getByText("Cup final special")).toBeVisible();
    expect(errors, errors.join("\n")).toEqual([]);
  });

  test("blocks can be dragged anywhere, and stay there", async ({ page }) => {
    const url = await createIssue(page, unique("E2E drag issue"));
    const block = () => editCanvas(page).locator("[data-block]", { hasText: "Final whistle" });
    /** Where the block sits on the page itself, as a share of the page's width. */
    const spot = async () => {
      await expect(block()).toBeVisible();
      const [b, c] = [(await block().boundingBox())!, (await editCanvas(page).boundingBox())!];
      return { x: (b.x - c.x) / c.width, y: (b.y - c.y) / c.width, abs: b };
    };

    const before = await spot();
    await page.mouse.move(before.abs.x + 20, before.abs.y + 10);
    await page.mouse.down();
    await page.mouse.move(before.abs.x + 20, before.abs.y - 120, { steps: 10 });
    await page.mouse.up();

    // It's lifted out of the flow, moved up, and still selected.
    await expect(page.getByText("Placed freely")).toBeVisible();
    const after = await spot();
    expect(before.abs.y - after.abs.y).toBeGreaterThan(80);
    await waitForSave(page);

    // Same spot on the page after a reload.
    await page.goto(url);
    await expect.poll(async () => (await spot()).y, { timeout: 10_000 }).toBeCloseTo(after.y, 2);
    expect((await spot()).x).toBeCloseTo(after.x, 2);

    // And it can go back in the flow.
    await editCanvas(page).getByText("Final whistle").click();
    await page.getByRole("button", { name: "Back in the flow" }).click();
    await expect(page.getByText("Placed freely")).toHaveCount(0);
  });

  test("pages can be added from any template, reordered and deleted", async ({ page }) => {
    await createIssue(page, unique("E2E pages issue"), /Simple/);
    await expect(page.getByRole("button", { name: /^Page \d+$/ })).toHaveCount(3);

    await page.getByRole("button", { name: "Add page" }).click();
    await page.getByRole("dialog").getByRole("button", { name: /Awards/ }).click();
    await expect(page.getByRole("button", { name: /^Page \d+$/ })).toHaveCount(4);
    await expect(editCanvas(page).getByText("The best of the year")).toBeVisible();

    // It went in after the page that was open (page 1), so it's page 2.
    await expect(page.getByText(/^Page 2 of 4$/)).toBeVisible();
    await page.getByRole("button", { name: "Move page earlier" }).click();
    await expect(page.getByText(/^Page 1 of 4$/)).toBeVisible();

    await page.getByRole("button", { name: "Delete page" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Delete page" }).click();
    await expect(page.getByRole("button", { name: /^Page \d+$/ })).toHaveCount(3);
    await waitForSave(page);
  });

  test("warns when a page holds more than fits", async ({ page }) => {
    await createIssue(page, unique("E2E overflow issue"), /Simple/);
    await expect(page.getByText(/Too much on this page/)).toHaveCount(0);

    await editCanvas(page).getByText(/Three lines that make people/).click();
    await page.getByRole("textbox", { name: /^Text/ }).fill(Array(60).fill("A long line of words.").join("\n\n"));
    await expect(page.getByText(/Too much on this page/)).toBeVisible();
  });

  test("won't let a second editor overwrite the first", async ({ page, context }) => {
    const url = await createIssue(page, unique("E2E conflict issue"));
    const other = await context.newPage();
    await other.goto(url);
    await expect(editCanvas(other)).toBeVisible();

    await page.getByRole("textbox", { name: "Issue title" }).fill("First editor's title");
    await waitForSave(page);

    await other.getByRole("textbox", { name: "Issue title" }).fill("Second editor's title");
    await expect(other.getByText(/Someone else saved this issue/).first()).toBeVisible({ timeout: 15_000 });
    await expect(other.getByRole("button", { name: "Reload" })).toBeVisible();
    await expect(other.getByRole("button", { name: "Publish", exact: true })).toBeDisabled();
  });

  test("the editor has no serious accessibility problems", async ({ page }) => {
    await createIssue(page, unique("E2E a11y issue"));
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
    const serious = results.violations.filter((v) => ["critical", "serious"].includes(v.impact ?? ""));
    expect(serious.map((v) => `${v.id}: ${v.help} e.g. ${v.nodes[0]?.target}`)).toEqual([]);
  });
});

test.describe("publishing and reading", () => {
  test("a published issue is on the shelf; unpublished it's gone", async ({ browser }) => {
    const title = unique("E2E shelf issue");
    const path = await publishedIssue(browser, title);

    const ctx = await browser.newContext(); // a logged-out visitor
    const page = await ctx.newPage();
    await page.goto("/magazine");
    await page.getByRole("link", { name: new RegExp(title) }).click();
    await expect(page).toHaveURL(new RegExp(`${path}$`));
    await expect(book(page)).toBeVisible();

    // Unpublish from the board side, and the link stops working.
    const admin = await browser.newContext({ storageState: STATE.dev });
    const adminPage = await admin.newPage();
    await adminPage.goto("/admin/magazine");
    const card = adminPage
      .locator("div.flex-col", { has: adminPage.getByRole("heading", { name: title }) })
      .last();
    await card.getByRole("button", { name: "Unpublish" }).click();
    await expect(adminPage.getByText(/Back to draft/)).toBeVisible();

    // A soft 404: the stream has committed a 200 by the time the page finds the
    // issue is gone (see scripts/smoke.mjs), but the reader sees the 404 screen.
    await page.goto(path);
    await expect(page.getByText(/not found|doesn.t exist|404/i).first()).toBeVisible();
    await expect(book(page)).toHaveCount(0);
    await Promise.all([ctx.close(), admin.close()]);
  });

  test("pages turn by dragging, by keys and by the page list", async ({ browser }) => {
    const path = await publishedIssue(browser, unique("E2E reader issue"));
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    const errors = watchForErrors(page);
    await page.goto(path);

    // Closed: the cover alone.
    await expect(page.getByText("Page 1 of 6")).toBeVisible();

    // Grab the cover and drag it open.
    await dragPage(page, 0.95, 0.15);
    await expect(page.getByText("Pages 2–3 of 6")).toBeVisible();
    await expect(page).toHaveURL(/#p2$/);

    // A small nudge isn't enough: the page falls back.
    await dragPage(page, 0.95, 0.935);
    await expect(page.getByText("Pages 2–3 of 6")).toBeVisible();

    await page.keyboard.press("ArrowRight");
    await expect(page.getByText("Pages 4–5 of 6")).toBeVisible();
    await page.keyboard.press("ArrowLeft");
    await expect(page.getByText("Pages 2–3 of 6")).toBeVisible();

    // Drag backwards, then jump with the page list.
    await dragPage(page, 0.05, 0.85);
    await expect(page.getByText("Page 1 of 6")).toBeVisible();
    await page.getByRole("navigation", { name: "Pages" }).getByRole("button", { name: "6" }).click();
    await expect(page.getByText("Page 6 of 6")).toBeVisible();

    // A shared #p link opens on that page.
    await page.goto("/magazine");
    await page.goto(`${path}#p4`);
    await expect(page.getByText("Pages 4–5 of 6")).toBeVisible();

    const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
    const serious = axe.violations.filter((v) => ["critical", "serious"].includes(v.impact ?? ""));
    expect(serious.map((v) => `${v.id}: ${v.help} e.g. ${v.nodes[0]?.target}`)).toEqual([]);
    expect(errors, errors.join("\n")).toEqual([]);
    await ctx.close();
  });

  test("on a phone, one page at a time and a swipe turns it @mobile", async ({ browser, page }) => {
    test.skip((page.viewportSize()?.width ?? 0) >= 1024, "Phone layout only");
    const path = await publishedIssue(browser, unique("E2E phone issue"));
    const errors = watchForErrors(page);
    await page.goto(path);
    await expect(page.getByText("Page 1 of 6")).toBeVisible();

    // The page fits the screen: no sideways scroll.
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(1);

    await dragPage(page, 0.9, 0.05);
    await expect(page.getByText("Page 2 of 6")).toBeVisible();

    // Tapping the right edge turns forward, the left edge back.
    await expect(book(page)).toBeVisible();
    const box = (await book(page).boundingBox())!;
    await page.mouse.click(box.x + box.width * 0.9, box.y + box.height / 2);
    await expect(page.getByText("Page 3 of 6")).toBeVisible();
    await page.mouse.click(box.x + box.width * 0.1, box.y + box.height / 2);
    await expect(page.getByText("Page 2 of 6")).toBeVisible();
    expect(errors, errors.join("\n")).toEqual([]);
  });
});
