# ActiveX Club

The platform for the ActiveX sports club at MIU — public site, member dashboard
and board admin in one Next.js app.

See [PLAN.md](PLAN.md) for the full feature spec.

---

## Running it

```bash
npm install
cp .env.example .env.local   # then fill in MONGODB_URI and AUTH_SECRET
npm run dev
```

Open http://localhost:3000.

**The site runs before you connect a database.** Every query falls back to sample
data, so you can click through the public pages and see the design immediately.
Logging in, and therefore the dashboard and admin, needs MongoDB.

### Connecting MongoDB

1. Create a free cluster at [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Put the connection string in `.env.local` as `MONGODB_URI`.
3. Generate a session secret: `openssl rand -base64 32` → `AUTH_SECRET`.
4. Seed the database:

```bash
npm run seed
```

That creates the departments, the badge set, default XP rules and levels, an
opening season, a President account, and an Admin Dev account for whoever
maintains the site. **Both passwords are printed once — copy them.** Set
`DEV_EMAIL` / `DEV_PASSWORD` in `.env.local` first if you want to choose the
Admin Dev's credentials yourself.

To also create sample members, events and announcements:

```bash
node --env-file=.env.local scripts/seed.mjs --demo
```

---

## How it is put together

| | |
|---|---|
| `src/app/(site)` | Public pages — home, events, league, leaderboard, sponsors, about, join |
| `src/app/(auth)` | Login |
| `src/app/dashboard` | Member dashboard, activities, progress, stats, trivia |
| `src/app/admin` | Board dashboard — 14 modules, each gated by permission |
| `src/app/trivia` | Taking a quiz and viewing published results |
| `src/app/actions` | Server actions: auth, applications, events, members, content, tournaments, trivia |
| `src/lib` | Constants, permissions, queries, gamification, auth, demo data |
| `src/models` | Mongoose schemas for all 22 collections |
| `src/components` | UI kit, motion kit, brand marks, dashboard and admin components |

### Roles

One person holds **exactly one** role — they are mutually exclusive.

`dev` › `president` › `vice_president` › `head` › `co_head` › `member`

Operational work (applications, events, attendance, announcements, XP,
tournaments, trivia, sponsors, analytics) goes down to **Co-Head**. Role
assignment, departments, member management and the audit log are **Vice
President and above**. XP rules, seasons and settings are **President only**.

**Admin Dev** (`dev`) is the maintainer's seat, not a club post. It holds every
permission the President does — `roleHas` returns true for it unconditionally,
so permissions added later are covered — plus two that are its alone:

- `accounts.edit_any` — rewrite any account's name, email, username, student
  ID, phone or status, and set a password on it directly. The President's
  account included. Every save is written to the audit log.
- `roles.assign_dev` — hand out or take away this role.

It cuts the other way too: an Admin Dev account cannot be moved, suspended,
reset or re-roled by anyone short of another Admin Dev, so the seat genuinely
sits above the President rather than only looking like it. The role is hidden
from the role pickers and the org chart for everyone else, and it never
appears on the public leaderboard or the board page — it is maintenance, not
membership.

Each department has **exactly one Head**, enforced in `assignRole` — promoting a
new one demotes the sitting Head to Co-Head and logs it.

Departments carry no special capabilities; they are groupings. All six do the
same work on the platform.

### Auth, without email

There is no email service anywhere in this project, by design.

- Applicants set their password on the application form.
- The account is created with `status: "applicant"` and cannot log in.
- Accepting them flips it to `active`; they log in immediately.
- Password resets are done by the President or a VP from the admin, which shows
  a temporary password on screen to pass on directly.
- An Admin Dev can instead set a chosen password on any account, which skips
  the forced change on next login.

Sessions are a signed JWT (`jose`) in an httpOnly cookie, checked in
`middleware.ts` and again server-side on every privileged action.

### Nothing is live

Scores are entered by an admin and pages revalidate on load. Trivia is
asynchronous: a quiz opens for a window, members answer once inside it, and the
board publishes results afterwards. There are no websockets.

---

## Brand assets

The real marks live in `public/brand/`:

| File | What it is | Where it works |
|---|---|---|
| `activex-mark.png` | The A-bolt-X monogram — white A, yellow bolt and X | Dark surfaces only. `<BoltMark>` puts it on a navy tile by default. |
| `activex-stamp.png` | The circular "You didn't QUIT. You paused." seal, navy and gold | Light surfaces. `<Stamp plate>` backs it with a white disc on dark panels. |

Both were cropped to their artwork bounds, and the favicon and PWA icons were
generated from the monogram, by:

```bash
node scripts/crop-brand.mjs
```

Re-run that if you replace either file. It is idempotent — cropping an already
cropped image changes nothing.

## Image uploads

Anywhere the admin asks for an image — event covers and galleries, announcements,
sponsor logos, trivia questions, the brand marks — you drag a file in or click to
browse. Pasting a URL is still there behind "Or paste a link", for a photo that
already lives somewhere else.

The files go into GridFS in the same MongoDB database as everything else, and are
served back from `/api/media/<id>` with an immutable cache header. That means
uploads work in development and in production with no extra account to open, and
on a read-only filesystem like Vercel's. Images only, up to 8 MB each, and you
have to be logged in.

To move the bytes to object storage later, change `storeMedia` and `mediaUrl` in
`src/lib/media.ts`. Nothing else knows where they live.

## Still to swap in

- **Photos** for events and the club story.
- **Turnstile** keys to turn on bot protection for the application form.

## Testing

| Command | What it checks | Needs |
| --- | --- | --- |
| `npm run lint` / `npm run typecheck` | ESLint (react-hooks, a11y rules) and TypeScript | nothing |
| `npm run test:unit` | Pure logic: permissions, levels, dates, JWTs, middleware redirects, the join-form schema | nothing |
| `npm run test:integration` | Server actions, gamification and the API routes against a real MongoDB | nothing: starts an in-memory `mongod` |
| `npm test` | Both of the above. Add `--coverage` (or `npm run test:coverage`) for a report in `coverage/` | |
| `npm run test:e2e` | Playwright in Chromium, on desktop and a phone viewport: public pages, login and redirects, every admin page, registering for an event, the join form, and axe accessibility checks in light and dark mode | `npm run build` first |
| `npm run test:smoke -- <url>` | Every route returns the right status and renders something | a running site |

The e2e suite starts `scripts/e2e-server.mjs`, which runs `next start`
against a throwaway database seeded with `seed.mjs --demo`. Your `.env.local`
database is never touched. To point the tests at a server you already have
running instead, set `E2E_BASE_URL`.

The accessibility spec runs axe (WCAG 2.1 AA) over every public, member and
admin page in light and dark mode, and fails on any critical or serious
finding. Brand colours used as text go through `readableColor()` /
`deepColor()` in `src/lib/utils.ts`, which keep them at 4.5:1 or better in
both themes. Form controls inside `<Field>` are named by its label
automatically; anything outside one needs its own `aria-label`.

### CI

`.github/workflows/ci.yml` runs on every push to `main` and every pull request:
lint and typecheck first, then unit tests, integration tests and the
production build in parallel, then the smoke test and Playwright against that
build. MongoDB comes from a service container. A dependency audit runs
alongside as report-only, and `codeql.yml` runs GitHub's security analysis.
Test reports and coverage are uploaded as artifacts on each run.

## Deploying

Push to GitHub, import the repo on Vercel, and set `MONGODB_URI`, `AUTH_SECRET`
and `NEXT_PUBLIC_SITE_URL` in the project's environment variables. Point the
domain through Cloudflare for DNS.

---

## Notes

- QR scanning uses the browser's built-in `BarcodeDetector`, which Chrome, Edge
  and Android support. On Safari and Firefox the scanner page falls back to a
  code box that does the same job.
- `npm run build` must pass before deploying; `npx tsc --noEmit` typechecks
  without building.
