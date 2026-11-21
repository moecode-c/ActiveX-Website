import { expect, test } from "@playwright/test";
import { watchForErrors } from "./helpers";

const PAGES = [
  ["/", /ActiveX/],
  ["/about", /About/i],
  ["/events", /Events/i],
  ["/leaderboard", /Leaderboard/i],
  ["/league", /League/i],
  ["/sponsors", /Sponsors/i],
  ["/join", /Join|Apply/i],
  ["/login", /Log in/i],
] as const;

test.describe("public pages", () => {
  for (const [path, title] of PAGES) {
    test(`${path} renders without errors @mobile`, async ({ page }) => {
      const errors = watchForErrors(page);
      const res = await page.goto(path);
      expect(res?.status()).toBe(200);
      await expect(page).toHaveTitle(title);
      // /login is a full-screen form with no <main>; everything else has one.
      await expect(page.locator(path === "/login" ? "form" : "main").first()).toBeVisible();
      await page.waitForLoadState("networkidle");
      expect(errors, errors.join("\n")).toEqual([]);
    });
  }

  test("the page never scrolls sideways @mobile", async ({ page }) => {
    for (const [path] of PAGES) {
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, `${path} overflows by ${overflow}px`).toBeLessThanOrEqual(1);
    }
  });

  test("an unknown path shows the 404 page", async ({ page }) => {
    const res = await page.goto("/no-such-page");
    expect(res?.status()).toBe(404);
    await expect(page.getByText(/not found|doesn.t exist|404/i).first()).toBeVisible();
  });

  test("an unknown event shows the 404 screen, not a crash", async ({ page }) => {
    await page.goto("/events/no-such-event");
    await expect(page.getByText(/not found|doesn.t exist|404/i).first()).toBeVisible();
  });

  test("events list links through to an event", async ({ page }) => {
    await page.goto("/events");
    const link = page.locator('a[href^="/events/"]').first();
    const href = await link.getAttribute("href");
    await link.click();
    await expect(page).toHaveURL(new RegExp(`${href}$`));
    await expect(page.locator("h1")).toBeVisible();
  });

  test("leaderboard links through to a profile", async ({ page }) => {
    await page.goto("/leaderboard");
    await page.locator('a[href^="/profile/"]').first().click();
    await expect(page).toHaveURL(/\/profile\//);
    await expect(page.locator("h1")).toBeVisible();
  });

  test("theme toggle switches and remembers dark mode", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/");
    await expect(page.locator("html")).not.toHaveAttribute("data-theme", "dark");
    await page.getByRole("button", { name: /dark mode/i }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect(page.getByRole("button", { name: /light mode/i })).toBeVisible();
  });

  test("serves a web app manifest", async ({ request }) => {
    const res = await request.get("/manifest.webmanifest");
    expect(res.ok()).toBe(true);
    const manifest = await res.json();
    expect(manifest.name).toBeTruthy();
  });
});
