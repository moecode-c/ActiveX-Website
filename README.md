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

That creates the six departments, the badge set, default XP rules and levels, an
opening season, and a President account. **The President's password is printed
once — copy it.**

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

`president` › `vice_president` › `head` › `co_head` › `member`

Operational work (applications, events, attendance, announcements, XP,
tournaments, trivia, sponsors, analytics) goes down to **Co-Head**. Role
assignment, departments, member management and the audit log are **Vice
President and above**. XP rules, seasons and settings are **President only**.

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

## Still to swap in

- **Photos** for events and the club story.
- **Cloudflare R2** credentials if you want uploads rather than pasted image URLs.
- **Turnstile** keys to turn on bot protection for the application form.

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
