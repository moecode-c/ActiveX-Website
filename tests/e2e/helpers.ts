import { expect, type Page } from "@playwright/test";

/** Seeded by scripts/e2e-server.mjs — throwaway credentials for a throwaway DB. */
export const DEV = {
  email: process.env.E2E_DEV_EMAIL ?? "e2e.dev@miuegypt.edu.eg",
  password: process.env.E2E_DEV_PASSWORD ?? "e2e-dev-password",
};

/** A plain department member from `seed.mjs --demo`. */
export const MEMBER = { email: "ziad.nabil@miuegypt.edu.eg", password: "activex2026" };

/** Saved sessions written by auth.setup.ts. */
export const STATE = {
  dev: "playwright/.auth/dev.json",
  member: "playwright/.auth/member.json",
};

export async function logIn(page: Page, who: { email: string; password: string }, next?: string) {
  await page.goto(next ? `/login?next=${encodeURIComponent(next)}` : "/login");
  await page.locator('input[name="email"]').fill(who.email);
  await page.locator('input[name="password"]').fill(who.password);
  await page.getByRole("button", { name: "Log in" }).click();
  // bcrypt plus the first render of the destination: slow on a loaded runner.
  await expect(page).not.toHaveURL(/\/login/, { timeout: 30_000 });
}

/**
 * The login form's error box. Next also renders an empty role="alert" route
 * announcer on every page, so a bare getByRole("alert") is ambiguous.
 */
export function formAlert(page: Page) {
  return page.locator("form [role=alert]");
}

/** Collects uncaught page errors so a test can assert there were none. */
export function watchForErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  page.on("console", (msg) => {
    if (msg.type() !== "error") return;
    const text = msg.text();
    // Failed favicon / image fetches are the network's business, not the app's.
    if (/Failed to load resource/.test(text)) return;
    errors.push(text);
  });
  return errors;
}
