import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { STATE } from "./helpers";

/**
 * Automated accessibility checks (WCAG 2.1 A/AA) with axe-core, in light and
 * dark mode. Any "critical" or "serious" finding fails the run.
 *
 * If a finding has to ship before it can be fixed, add its rule id to KNOWN
 * with a reason: it is then reported as an annotation instead of failing,
 * so it stays visible. Delete the entry once it is fixed.
 */
const KNOWN: Record<string, string> = {};

async function audit(page: import("@playwright/test").Page, name: string) {
  await page.waitForLoadState("networkidle");
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();

  await test.info().attach(`axe-${name}.json`, {
    body: JSON.stringify(results.violations, null, 2),
    contentType: "application/json",
  });

  const serious = results.violations.filter((v) =>
    ["critical", "serious"].includes(v.impact ?? ""),
  );
  for (const v of serious.filter((v) => KNOWN[v.id])) {
    test.info().annotations.push({
      type: "known a11y issue",
      description: `${v.id} (${v.nodes.length}×): ${KNOWN[v.id]}`,
    });
  }
  const blocking = serious.filter((v) => !KNOWN[v.id]);
  const summary = blocking
    .map((v) => `${v.impact} ${v.id}: ${v.help} (${v.nodes.length}×) e.g. ${v.nodes[0]?.target}`)
    .join("\n");
  expect(blocking, summary).toEqual([]);
}

for (const path of ["/", "/about", "/events", "/leaderboard", "/league", "/sponsors", "/magazine", "/join", "/login"]) {
  for (const scheme of ["light", "dark"] as const) {
    test(`${path} (${scheme}) has no serious accessibility violations`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
      await page.goto(path);
      await audit(page, `${path}-${scheme}`);
    });
  }
}

const MEMBER_PAGES = ["/dashboard", "/dashboard/activities", "/dashboard/progress", "/dashboard/analytics", "/dashboard/trivia"];
const ADMIN_PAGES = [
  "/admin",
  "/admin/applications",
  "/admin/members",
  "/admin/roles",
  "/admin/events",
  "/admin/attendance",
  "/admin/gamification",
  "/admin/magazine",
  "/admin/settings",
];

for (const [who, pages] of [["member", MEMBER_PAGES], ["dev", ADMIN_PAGES]] as const) {
  test.describe(`signed in as ${who}`, () => {
    test.use({ storageState: STATE[who] });
    for (const path of pages) {
      for (const scheme of ["light", "dark"] as const) {
        test(`${path} (${scheme}) has no serious accessibility violations`, async ({ page }) => {
          await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
          await page.goto(path);
          await audit(page, `${path}-${scheme}`);
        });
      }
    }
  });
}
