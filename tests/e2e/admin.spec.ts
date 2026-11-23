import { expect, test } from "@playwright/test";
import { STATE, watchForErrors } from "./helpers";

test.use({ storageState: STATE.dev });

const SECTIONS = [
  "",
  "applications",
  "members",
  "roles",
  "events",
  "attendance",
  "announcements",
  "tournaments",
  "trivia",
  "gamification",
  "sponsors",
  "magazine",
  "analytics",
  "audit",
  "settings",
];

test.describe("admin pages render for the Admin Dev", () => {
  for (const section of SECTIONS) {
    const path = `/admin${section ? `/${section}` : ""}`;
    test(path, async ({ page }) => {
      const errors = watchForErrors(page);
      const res = await page.goto(path);
      expect(res?.status()).toBe(200);
      await expect(page).toHaveURL(new RegExp(`${path}$`));
      await expect(page.locator("main")).toBeVisible();
      await expect(page.getByText("Application error")).toHaveCount(0);
      await page.waitForLoadState("networkidle");
      expect(errors, errors.join("\n")).toEqual([]);
    });
  }
});
