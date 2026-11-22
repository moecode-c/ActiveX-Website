import { expect, test } from "@playwright/test";
import { DEV, MEMBER, formAlert, logIn } from "./helpers";

test.describe("signing in", () => {
  test("a wrong password is refused with a message", async ({ page }) => {
    await page.goto("/login");
    await page.locator('input[name="email"]').fill(MEMBER.email);
    await page.locator('input[name="password"]').fill("definitely-wrong");
    await page.getByRole("button", { name: "Log in" }).click();
    await expect(formAlert(page)).toContainText("don't match");
    await expect(page).toHaveURL(/\/login/);
  });

  test("a member lands on their dashboard @mobile", async ({ page }) => {
    await logIn(page, MEMBER);
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.getByText("Ziad Nabil", { exact: false }).first()).toBeVisible();
  });

  test("a protected page sends you to login and back again", async ({ page }) => {
    await page.goto("/dashboard/progress");
    await expect(page).toHaveURL(/\/login\?next=%2Fdashboard%2Fprogress/);
    await page.locator('input[name="email"]').fill(MEMBER.email);
    await page.locator('input[name="password"]').fill(MEMBER.password);
    await page.getByRole("button", { name: "Log in" }).click();
    await expect(page).toHaveURL(/\/dashboard\/progress$/);
  });

  test("a crafted ?next= cannot send you off the site", async ({ page }) => {
    await logIn(page, MEMBER, "//example.com");
    await expect(page).toHaveURL(/localhost.*\/dashboard$/);
  });

  test("members are kept out of the admin", async ({ page }) => {
    await logIn(page, MEMBER);
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/dashboard\?error=forbidden/);
  });

  test("a signed-in member is bounced off /login and /join", async ({ page }) => {
    await logIn(page, MEMBER);
    await page.goto("/login");
    await expect(page).toHaveURL(/\/dashboard$/);
    await page.goto("/join");
    await expect(page).toHaveURL(/\/dashboard$/);
  });

  test("the Admin Dev lands on the admin overview", async ({ page }) => {
    await logIn(page, DEV);
    await expect(page).toHaveURL(/\/admin$/);
  });

  test("a member can log out from the site header @mobile", async ({ page }) => {
    await logIn(page, MEMBER);
    // On a phone the header's account buttons live behind the menu.
    const menu = page.getByRole("button", { name: "Menu" });
    if (await menu.isVisible()) await menu.click();
    await page.getByRole("button", { name: "Log out" }).filter({ visible: true }).click();
    await expect(page).toHaveURL(/\/$/);
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login/);
  });

  test("logging out ends the session", async ({ page }) => {
    await logIn(page, DEV);
    await page.getByRole("button", { name: "Log out" }).first().click();
    await expect(page).toHaveURL(/\/$/);
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/login/);
  });
});
