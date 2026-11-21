import { expect, test } from "@playwright/test";
import { STATE, formAlert } from "./helpers";

test.describe("member flows", () => {
  // These change shared rows (one member, one event), so they run in order.
  test.describe.configure({ mode: "serial" });

  test.use({ storageState: STATE.member });

  test("register for an event, then cancel", async ({ page }) => {
    await page.goto("/events");

    // The first upcoming event the member can still sign up for.
    const links = await page.locator('a[href^="/events/"]').evaluateAll((as) =>
      [...new Set(as.map((a) => a.getAttribute("href")!))],
    );
    const register = page.getByRole("button", { name: "Register", exact: true });
    const cancel = page.getByRole("button", { name: "Cancel registration" });

    let found = false;
    for (const href of links) {
      await page.goto(href);
      // The registration card is a client component: give it time to render
      // before deciding this event has nothing to click.
      const settled = await register
        .or(cancel)
        .or(page.getByRole("button", { name: "Join the waitlist" }))
        .first()
        .waitFor({ timeout: 5_000 })
        .then(() => true)
        .catch(() => false);
      if (!settled || !(await register.isVisible())) continue;

      await register.click();
      await expect(page.getByText("You're in.").first()).toBeVisible();
      await expect(cancel).toBeVisible();
      await cancel.click();
      await expect(page.getByText("Registration cancelled.").first()).toBeVisible();
      await expect(register).toBeVisible();
      found = true;
      break;
    }
    expect(found, "no event with an open Register button").toBe(true);
  });
});

test.describe("joining the club", () => {
  test.describe.configure({ mode: "serial" });

  const applicant = {
    name: "Playwright Applicant",
    email: `pw.applicant.${Date.now()}@miuegypt.edu.eg`,
    studentId: `PW-${Date.now()}`,
    password: "pw-applicant-pass",
  };

  test("step one validates before moving on", async ({ page }) => {
    await page.goto("/join");
    await page.getByPlaceholder("Your name as it appears at MIU").fill("Someone");
    await page.getByPlaceholder("you@miuegypt.edu.eg").fill("someone@gmail.com");
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.getByText(/university email/i).first()).toBeVisible();
    await expect(page.getByText("Step 1 of 5")).toBeVisible();
  });

  test("an applicant submits and lands on the board's review list", async ({ page, browser }) => {
    // Five form steps and three browser sessions.
    test.setTimeout(120_000);
    await page.goto("/join");
    // A draft from an earlier run would prefill the form.
    await page.evaluate(() => localStorage.clear());
    await page.reload();

    await page.getByPlaceholder("Your name as it appears at MIU").fill(applicant.name);
    await page.getByPlaceholder("you@miuegypt.edu.eg").fill(applicant.email);
    await page.getByPlaceholder("e.g. 2021/12345").fill(applicant.studentId);
    await page.getByPlaceholder("01X XXXX XXXX").fill("01012345678");
    const passwords = page.locator('input[type="password"]');
    await passwords.nth(0).fill(applicant.password);
    await passwords.nth(1).fill(applicant.password);
    await page.getByRole("button", { name: "Continue" }).click();

    await expect(page.getByText("Step 2 of 5")).toBeVisible();
    await page.getByRole("button", { name: /^HR/ }).first().click();
    await page.getByRole("button", { name: "Continue" }).click();

    await expect(page.getByText("Step 3 of 5")).toBeVisible();
    await page.getByRole("button", { name: "No", exact: true }).click();
    await page.getByRole("button", { name: "Continue" }).click();

    await expect(page.getByText("Step 4 of 5")).toBeVisible();
    await page.getByRole("button", { name: "Continue" }).click();

    await expect(page.getByText("Step 5 of 5")).toBeVisible();
    await page
      .getByPlaceholder("What draws you to the club?")
      .fill("I want to play more football and help run the club's events.");
    await page.getByRole("checkbox").last().check();
    await page.getByRole("button", { name: "Submit application" }).click();

    await expect(page.getByText("Application received")).toBeVisible();

    // Not in yet
    const ctx = await browser.newContext();
    const other = await ctx.newPage();
    await other.goto("/login");
    await other.locator('input[name="email"]').fill(applicant.email);
    await other.locator('input[name="password"]').fill(applicant.password);
    await other.getByRole("button", { name: "Log in" }).click();
    await expect(formAlert(other)).toContainText(/under review/i);

    // The Admin Dev can see it on the applications board
    const adminCtx = await browser.newContext({ storageState: STATE.dev });
    const admin = await adminCtx.newPage();
    await admin.goto("/admin/applications");
    await expect(admin.getByText(applicant.name).first()).toBeVisible();
    await Promise.all([ctx.close(), adminCtx.close()]);
  });
});
