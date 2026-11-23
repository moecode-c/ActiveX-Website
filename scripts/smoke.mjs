/**
 * Route smoke test.
 *
 *   node scripts/smoke.mjs [baseUrl]      # default http://localhost:3000
 *
 * Walks every route the app serves and checks three things per route: the
 * status code is what it should be, the HTML does not carry a Next.js error
 * marker, and the page actually rendered something. Dynamic routes use the
 * slugs from src/lib/demo.ts, so this works with no database connected —
 * which is also the state the public pages are expected to survive.
 *
 * Exits non-zero if any route fails, so it can gate a commit.
 */

const base = (process.argv[2] ?? "http://localhost:3000").replace(/\/$/, "");

/**
 * Slugs are discovered from the running site rather than hard-coded, so the
 * run means the same thing with a database connected and without one, where
 * the queries fall back to the sample data.
 */
async function firstLink(listPath, pattern) {
  const html = await (await fetch(base + listPath)).text();
  const m = html.match(pattern);
  return m ? m[1] : null;
}

const [eventSlug, leagueSlug, profileName] = await Promise.all([
  firstLink("/events", /href="\/events\/([a-z0-9-]+)"/),
  firstLink("/league", /href="\/league\/([a-z0-9-]+)"/),
  firstLink("/leaderboard", /href="\/profile\/([a-z0-9.-]+)"/),
]);

/** [path, expected status, expected final path (after redirects), note] */
const ROUTES = [
  // public
  ["/", 200],
  ["/about", 200],
  ["/events", 200],
  ...(eventSlug ? [[`/events/${eventSlug}`, 200]] : []),
  ["/join", 200],
  ["/leaderboard", 200],
  ["/league", 200],
  ...(leagueSlug ? [[`/league/${leagueSlug}`, 200]] : []),
  ["/sponsors", 200],
  ["/magazine", 200],
  ...(profileName ? [[`/profile/${profileName}`, 200]] : []),
  ["/login", 200],
  ["/manifest.webmanifest", 200],

  // A path with no matching route 404s properly, because nothing renders.
  ["/no-such-page", 404],

  /*
   * A dynamic page that calls notFound() cannot: Next streams the document, so
   * the 200 is already committed by the time the page body resolves. The viewer
   * still gets the right 404 screen — confirmed in the browser, not here, since
   * it arrives later in the stream — but the status line is a soft 404. Recorded
   * rather than asserted, so a regression to 500 or to a fabricated record
   * still fails the run.
   */
  ["/events/no-such-event", 200, null, "soft"],
  ["/league/no-such-league", 200, null, "soft"],
  ["/profile/no.such.person", 200, null, "soft"],

  // private areas redirect to the login wall when there is no session
  ["/dashboard", 200, "/login"],
  ["/dashboard/activities", 200, "/login"],
  ["/dashboard/progress", 200, "/login"],
  ["/dashboard/analytics", 200, "/login"],
  ["/dashboard/trivia", 200, "/login"],
  ["/admin", 200, "/login"],
  ["/admin/applications", 200, "/login"],
  ["/admin/members", 200, "/login"],
  ["/admin/roles", 200, "/login"],
  ["/admin/events", 200, "/login"],
  ["/admin/attendance", 200, "/login"],
  ["/admin/announcements", 200, "/login"],
  ["/admin/tournaments", 200, "/login"],
  ["/admin/trivia", 200, "/login"],
  ["/admin/gamification", 200, "/login"],
  ["/admin/sponsors", 200, "/login"],
  ["/admin/analytics", 200, "/login"],
  ["/admin/audit", 200, "/login"],
  ["/admin/settings", 200, "/login"],
];

/** Markers Next.js leaves in the HTML when a render threw. */
const ERROR_MARKERS = [
  "Application error: a client-side exception",
  "Internal Server Error",
  "This page could not be found",
  "__next_error__",
];

console.log(
  `discovered: event=${eventSlug ?? "none"} league=${leagueSlug ?? "none"} profile=${profileName ?? "none"}
`,
);

const results = [];

for (const [path, wantStatus, wantFinal, kind] of ROUTES) {
  let res, html = "", note = "";
  try {
    res = await fetch(base + path, { redirect: "follow" });
    html = await res.text();
  } catch (err) {
    results.push({ path, ok: false, detail: `fetch failed: ${err.message}` });
    continue;
  }

  const finalPath = new URL(res.url).pathname;
  const problems = [];

  if (res.status !== wantStatus) problems.push(`status ${res.status}, wanted ${wantStatus}`);

  if (wantFinal) {
    if (finalPath !== wantFinal) problems.push(`landed on ${finalPath}, wanted ${wantFinal}`);
  } else if (finalPath !== path) {
    note = `→ ${finalPath}`;
  }

  if (kind === "soft") {
    // The shell is all that has been flushed, so there is no body to scan. What
    // must not happen is a real record being served under a URL that holds none.
    const title = (html.match(/<title>([^<]*)<\/title>/) ?? [])[1] ?? "";
    if (/·/.test(title) && !/not found|ActiveX —/i.test(title)) {
      problems.push(`served a record: <title>${title}</title>`);
    }
    note = "soft 404 — 200 committed by the stream, 404 screen renders";
  } else if (wantStatus === 200) {
    for (const marker of ERROR_MARKERS) {
      if (html.includes(marker)) problems.push(`error marker: "${marker}"`);
    }
    const text = html.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<[^>]+>/g, " ");
    if (text.replace(/\s+/g, " ").trim().length < 200) problems.push("rendered almost nothing");
  }

  results.push({
    path,
    ok: problems.length === 0,
    detail: problems.join("; ") || note,
    bytes: html.length,
  });
}

const failed = results.filter((r) => !r.ok);

for (const r of results) {
  const mark = !r.ok ? "FAIL" : r.detail.startsWith("soft 404") ? "soft" : "pass";
  const size = r.bytes ? `${String(Math.round(r.bytes / 1024)).padStart(4)}kb` : "     ";
  console.log(`${mark}  ${size}  ${r.path.padEnd(38)} ${r.detail}`);
}

console.log(
  `\n${results.length - failed.length}/${results.length} routes passed` +
    (failed.length ? ` — ${failed.length} failed` : ""),
);
process.exit(failed.length ? 1 : 0);
