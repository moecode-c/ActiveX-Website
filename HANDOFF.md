# Handoff — apply the ActiveX design system to the dashboard and admin

> Paste everything below this line into a new chat, in the project folder
> `C:\Users\ASUS\Desktop\ActiveX-Website`.

---

## What you're picking up

This is **ActiveX**, the sports club platform for MIU (Misr International
University). A previous session built the whole thing and then redesigned the
public site around the club's brand. **Your job is to carry that design into
the member dashboard and the board admin**, which still use the old generic
layout.

Read `PLAN.md` first — it's the locked feature spec and the source of truth for
the domain rules. `README.md` covers setup.

### Stack

Next.js 15.5.28 (App Router) · TypeScript · Tailwind CSS v4 · MongoDB +
Mongoose · custom auth (`jose` JWT in an httpOnly cookie + bcrypt) · Framer
Motion · Recharts · deploy to Vercel with Cloudflare for DNS/R2.

Two deliberate constraints, do not reintroduce either:

- **No email service anywhere.** Applicants set their own password on the form;
  the account activates when the board accepts them. Password resets are done
  from the admin, which shows a temporary password on screen to pass on.
- **Nothing is live.** No websockets. Scores are entered by an admin and pages
  revalidate on load. Trivia is asynchronous — a quiz opens for a window,
  members answer once inside it, the board publishes results afterwards.

### Running it

```bash
npm install
npm run dev          # http://localhost:3000
npx tsc --noEmit     # typecheck
npm run build        # must pass before committing
```

**The site runs with no database.** Every query in `src/lib/queries.ts`,
`admin-queries.ts` and `member-queries.ts` falls back to sample data from
`src/lib/demo.ts` when `MONGODB_URI` is absent, so the public pages render
immediately.

⚠️ **Logging in still needs MongoDB**, so `/dashboard` and `/admin` redirect to
`/login` without it. To see the pages you're redesigning you must either set up
a free MongoDB Atlas cluster, put the URI and an `AUTH_SECRET` in `.env.local`,
and run `npm run seed` (it prints a President password once) — or work from the
code and verify by reading it. **Do not add an auth bypass** to get around this.

---

## The design system

The brand is a distressed ink stamp, speed stripes cut through the X of the
monogram, and a diagonal lightning bolt, in navy and gold. The design follows
from that: **athletic poster, not SaaS dashboard.** Everything below already
exists — use it, don't invent a parallel system.

### Type — three faces, three jobs

| Variable | Face | Used for |
|---|---|---|
| `--font-display` | **Anton** | Poster headlines, section titles, big figures. One weight, very condensed, meant to be set large. `h1`–`h3` get it automatically, uppercase, `leading-[0.92]`. |
| `--font-condensed` | **Barlow Condensed** | Broadcast furniture — nav, labels, chips, table heads, buttons. Nearly always via `.ax-label`. |
| `--font-sans` | **Inter** | Paragraphs only. |

### Colour

`--color-ax-ink #0B1033` · `--color-ax-blue #203FD7` · `--color-ax-yellow
#FED501` · `--color-ax-paper #F4F3EE`

Semantic tokens, which flip for dark mode: `--bg`, `--bg-subtle`,
`--bg-elevated`, `--border` (2px, ink), `--border-soft`, `--edge` (shadow
colour), `--text`, `--text-muted`, `--accent`, `--spark`.

Yellow is for **fills, rules and highlights — never body text on paper.**

### Shape language

- **No border radius.** It was swept out of the whole app on purpose. Circles
  (`rounded-full`) survive only for discs, dots and blur orbs.
- **2px borders** (`border-2 border-[var(--border)]`), not hairlines.
- **Hard offset shadows**, not soft blur: `shadow-[3px_3px_0_0_var(--edge)]`,
  `5px` on hover.
- **A corner cut at the bolt's angle** on buttons: `.ax-cut` / `.ax-cut-sm`.
  ⚠️ `clip-path` crops `box-shadow`, so cut elements use
  `.ax-cut-shadow` (a `filter: drop-shadow`) instead.

### Utilities in `globals.css`

`ax-label` (uppercase, tracked, condensed) · `ax-figure` (tabular scoreboard
numerals in Anton) · `ax-outline` (outlined poster type — set `--outline` for
the stroke colour, `currentColor` resolves to the transparent fill and draws
nothing) · `ax-stripes` · `ax-stripes-diagonal` · `ax-hazard` (moving hazard
rule) · `ax-grain` (print grain over flat navy) · `ax-grid-bg` · `ax-panel` ·
`ax-skeleton` / `ax-skeleton-striped` · `ax-holo` · `no-scrollbar`

### Components you should be reusing

| File | What's in it |
|---|---|
| `components/ui/index.tsx` | Button, Card, Chip, Input/Textarea/Select, Label, Field, Checkbox, PillSelect, Avatar (square), Progress (`segments` for a stepped meter), **Stat** (scoreboard block with an accent rule), Tabs (underline bar), TableWrap/Th/Td, EmptyState, Divider |
| `components/kinetic.tsx` | **SectionHeading** (numbered kicker on a rule, then a poster title — the anchor for every section), Marquee, HazardRule, PosterLine (headline that assembles word by word), Spotlight (cursor light for dark panels), ScrollProgress, Parallax, **Score** (counts up in view) |
| `components/motion.tsx` | Reveal, Stagger/StaggerItem, Counter, Tilt, Magnetic, Countdown |
| `components/brand.tsx` | BoltMark, Logo, **Stamp**, LevelRing, Flame, ParticleField |
| `components/skeletons.tsx` | Skel, SkelLines, PageHeaderSkeleton, StatRowSkeleton, EventCardSkeleton, EventsGridSkeleton, TableSkeleton, BadgeGridSkeleton, CardGridSkeleton, SlabSkeleton, **DashboardSkeleton**, **AdminSkeleton** |
| `components/page-header.tsx` | PageHeader — the standing interior-page anchor |

### Patterns the public site establishes

- **Numbered sections.** `SectionHeading` with `index="01"`, a kicker, then the
  title set large.
- **Dark ink slabs** for hero-weight moments: `bg-ax-ink` + `ax-grain` +
  `ax-stripes-diagonal` at `text-white/[0.05]` + `<Spotlight>`, closed with a
  `<HazardRule />`.
- **Scoreboard figures** — `ax-figure` at 3xl–6xl, with `<Score>` to count up.
- **Editorial numbered lists** instead of grids of identical cards. See the
  departments section on the home page: big coloured index, name in Anton,
  colour wipe on hover, arrow.
- **Fixture-style cards.** See `EventCard` — the date is the loudest element,
  the discipline sits in a coloured bar, capacity is a segmented meter.

Look at `src/app/(site)/page.tsx` and `components/home/hero.tsx` for the fullest
expression of all of it.

---

## Your task

Apply that language to the layouts in:

**Member dashboard** — `src/app/dashboard/*` and
`src/components/dashboard/widgets.tsx`
(overview, activities, progress, analytics, trivia)

**Board admin** — `src/app/admin/*` and `src/components/admin/*`
(overview, applications, members, roles, events, attendance, announcements,
gamification, tournaments, trivia, sponsors, analytics, audit, settings)

The shared primitives are already redesigned, so buttons, cards, inputs and
tables look right. **What's still generic is the composition** — section
headings, page structure, how data is given weight, where the brand shows up.

Suggestions, not instructions — use your judgement:

- The dashboard hero strip is already a dark slab; push it further with the
  stripe texture and grain, and give the XP figure scoreboard weight.
- Admin module headers should use the same numbered-kicker anchor as the public
  sections, via `AdminHeader` or `SectionHeading`.
- The admin overview reads as a stat grid; a scoreboard row like the home page
  would land harder.
- The applications board columns and the org chart are both candidates for the
  editorial-list treatment rather than uniform cards.
- Charts (`components/admin/charts.tsx`) still use soft defaults — square them
  off and move them onto the brand palette.

Keep it **accessible**: WCAG AA contrast, visible focus rings (already a 3px
yellow outline), and every decorative animation behind
`prefers-reduced-motion`.

---

## Domain rules — don't break these

- **Roles are mutually exclusive.** One person holds exactly one:
  `president` › `vice_president` › `head` › `co_head` › `member`. President and
  VP are club-wide with no department.
- **Exactly one Head per department**, enforced in `assignRole` — promoting a
  new one demotes the sitting Head to Co-Head and logs it.
- **Permissions:** everything operational (applications, events, attendance,
  announcements, XP, tournaments, trivia, sponsors, analytics) goes down to
  **Co-Head**. Role assignment, departments, member management, password resets
  and the audit log are **VP and above**. XP rules, seasons and settings are
  **President only**. The matrix lives in `src/lib/constants.ts`.
- **Four departments:** HR · PR · Media & Design · Coordination & Events.
- **Nine sports:** Volleyball, Basketball, Football, Martial Arts, Hyrox, Gym,
  Ping Pong, Tennis, Padel. Driven from `SPORTS` — don't hard-code copies.
- The flagship competition is **The Comeback Athlete Academy**.
- The slogan is **"You didn't quit. You paused. — Line up again!!"** and it is
  the home page's headline.
- Anything counted in copy should be **derived from the data**, not typed as a
  number. Hard-coded counts have already contradicted the lists twice.

---

## Gotchas that cost the last session real time

1. **Never run `npm run build` while `npm run dev` is running.** The build
   replaces `.next`, the dev server then 404s its own chunks, the client never
   hydrates, and every Framer Motion element freezes at its `initial` state —
   so the page looks broken in a way that mimics a real bug. Stop the dev
   server, build, restart it.
2. **Browser-pane screenshots are unreliable here.** Blank or half-painted
   frames are common. Confirm anything suspicious by querying the DOM
   (`getComputedStyle`, `getBoundingClientRect`) before concluding it's broken.
3. **`clip-path` crops `box-shadow`.** Cut-corner elements need
   `filter: drop-shadow(...)`.
4. **Hydration and floats.** Values from `Math.sin`/`cos` serialise differently
   on server and client. Round them (see `round()` in `brand.tsx`).
5. **Tailwind v4 version lock.** `tailwindcss` and `@tailwindcss/postcss` must
   be the exact same version or the build fails with a confusing oxide scanner
   error.
6. **`Reveal` shows immediately** if the element is already on screen at mount,
   so above-the-fold content never sits invisible waiting on an observer.
7. **Server-action files may only export async functions.** That's why the zod
   schema lives in `src/lib/application-schema.ts`, not in the action.

---

## How to work

- Typecheck with `npx tsc --noEmit` and make sure `npm run build` passes before
  each commit.
- **Commit every ~1500–2000 lines of change**, with an imperative subject and a
  body explaining *why*, and end the message with:
  `Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>`
- Nothing has been pushed to a remote. Branch is `main`.
- Real brand assets are in `public/brand/` (`activex-mark.png`,
  `activex-stamp.jpg`). `node scripts/crop-brand.mjs` re-crops them and
  regenerates the favicon and PWA icons if either is replaced.
- Still outstanding for the owner: club photos, board names and photos,
  founding year and mission copy, a domain, and MongoDB credentials.
