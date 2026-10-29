# ActiveX Club — Website Plan

> MIU sports club platform. Single source of truth for the build.
> Status: **spec locked** — implementation in progress.

---

## 1. Brand

| Token | Hex | Use |
|---|---|---|
| `--ax-blue` | `#203FD7` | Primary. Headers, nav, text, trust. |
| `--ax-yellow` | `#FED501` | CTAs, XP, energy, highlights, badges. **Fills and glows only — never text on white.** |
| `--ax-white` | `#FFFFFF` | Surfaces |
| `--ax-ink` | `#0B1033` | Dark-mode base, body text |
| `--ax-slate` | `#6B7490` | Secondary text, borders |

Logos: A⚡X lightning monogram + circular distressed stamp
(*"You didn't QUIT. You paused. — LineUpAgain"*), both in `public/brand/`.

The monogram is a white A with a yellow bolt and X, so it only reads on a dark
surface and is given a navy tile. The stamp is navy and gold, so it only reads
on a light surface and is given a white disc wherever the background is dark.

Voice: comeback energy. Momentum. "Line up again."

Fonts: **Space Grotesk** (headings) + **Inter** (body), self-hosted via `next/font`.

---

## 2. Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 15 (App Router) + TypeScript |
| Styling | Tailwind CSS v4 + ActiveX design tokens |
| Animation | Framer Motion, CSS keyframes, canvas-confetti |
| Database | **MongoDB Atlas** + Mongoose |
| Auth | Custom credentials auth — bcryptjs + `jose` JWT in an httpOnly cookie |
| Media | Cloudflare R2 (S3-compatible) |
| Charts | Recharts |
| Hosting | Vercel |
| DNS / CDN / bot protection | Cloudflare + Turnstile |
| Language | English only |

**No email service anywhere. No realtime / websockets anywhere.**

---

## 3. Roles

One person holds **exactly one role**. Roles are mutually exclusive — no dual-holding.

| Role | Count | Department |
|---|---|---|
| `president` | 1+ | none (club-wide) |
| `vice_president` | 1+ | none (club-wide) |
| `head` | **exactly 1 per department** (enforced) | required |
| `co_head` | unlimited per department | required |
| `member` | unlimited | required |

Departments: `HR` · `PR` · `Media & Design` · `Coordination` · `Event Planning` · `Ushering`

Departments are organizational groupings only. They carry **no special capabilities** —
every department can perform every dashboard action. They exist so you know who belongs
where, who leads what, and so announcements can be targeted.

### Permission matrix

| Capability | Pres | VP | Head | Co-Head | Member |
|---|:--:|:--:|:--:|:--:|:--:|
| **Operational — down to Co-Head** | | | | | |
| Review + decide applications (accept/reject/pending) | Y | Y | Y | Y | - |
| Create & edit events / sessions | Y | Y | Y | Y | - |
| Upload media to an event | Y | Y | Y | Y | - |
| QR check-in / attendance | Y | Y | Y | Y | - |
| Post announcements (club-wide or any dept) | Y | Y | Y | Y | - |
| Award / revoke XP manually | Y | Y | Y | Y | - |
| Create tournaments, enter scores, MVP | Y | Y | Y | Y | - |
| Create trivia quizzes & publish results | Y | Y | Y | Y | - |
| Manage sponsors | Y | Y | Y | Y | - |
| View club-wide analytics | Y | Y | Y | Y | - |
| View members directory | Y | Y | Y | Y | - |
| **Restricted — leadership only** | | | | | |
| Assign Vice Presidents | Y | - | - | - | - |
| Assign Heads & Co-Heads | Y | Y | - | - | - |
| Create / rename departments | Y | Y | - | - | - |
| Move members between departments | Y | Y | - | - | - |
| Suspend / remove members | Y | Y | - | - | - |
| Reset a member's password | Y | Y | - | - | - |
| View audit log | Y | Y | - | - | - |
| Edit XP rules & level thresholds | Y | - | - | - | - |
| Start / reset a season | Y | - | - | - | - |
| Club settings | Y | - | - | - | - |

Head and Co-Head share identical permissions. The difference is title, position in the
org chart, and the one-Head-per-department rule.

---

## 4. Auth (no email)

1. Applicant fills `/join` **and sets a password there**.
2. A `users` record is created with `status: "applicant"` — login blocked.
3. On **Accept**, the account flips to `status: "active"`, role `member`, assigned
   department. They log in immediately with their MIU email + chosen password.
4. On **Reject**, the record stays archived and never activates.

Password reset: Pres/VP reset from the admin; the system shows a generated temporary
password on screen to copy and pass along manually.
Manual account creation is available for members who join without applying.

Sessions: signed JWT (`jose`, HS256) in an httpOnly, SameSite=Lax cookie, 30-day expiry.
Route protection via `middleware.ts` + a server-side `requireRole()` guard on every
privileged action.

---

## 5. Public site

| Route | Contents |
|---|---|
| `/` | Hero with animated bolt + particles, stat counters, next events, league strip, badge showcase, sponsors, join CTA |
| `/about` | Story, the "You didn't QUIT. You paused." manifesto, the 6 departments, board org chart |
| `/events` | Filterable grid, type/date filters |
| `/events/[slug]` | Detail, gallery, venue, register |
| `/league` | Tournament hub — all tournaments, seasons |
| `/league/[slug]` | Bracket or fixtures, standings, top scorers, match list |
| `/leaderboard` | Season + all-time XP boards, podium, department filter |
| `/sponsors` | Tiered logo wall |
| `/join` | 5-step application form |
| `/login` | Credentials login |

---

## 6. Member dashboard

`/dashboard` — widget grid:

1. **Hero strip** — avatar, animated level ring, XP to next level, streak flame, rank, personal QR
2. **Next up** — countdown to the nearest registered event; check-in opens 30 min before
3. **My activities** — registrations with status chips (Confirmed / Waitlist / Attended / Missed)
4. **Announcements** — own department + club-wide, unread dots, pinned
5. **Recommended for you** — from interests, sport background, past attendance
6. **Streak widget** — 7-day dots, freeze tokens, the stamp on a break
7. **Mini leaderboard** — top 3 + own row highlighted
8. **Badge shelf** — recently earned + next locked badge teaser
9. **Open trivia** — any quiz inside its window, with countdown

Sub-pages: `/dashboard/activities` · `/dashboard/progress` · `/dashboard/analytics` ·
`/dashboard/trivia` · `/profile/[username]` (public member card)

*(The original "Tasks & deadlines" widget is removed along with the Tasks module.)*

### Personal analytics
Attendance donut · attendance trend line · XP over time with level-up markers ·
GitHub-style activity heatmap in blue/yellow · sport breakdown radar ·
volunteer hours · vs-department-average comparison · **Semester Wrapped**.

---

## 7. Gamification

### XP rules (admin-editable, stored in `settings`)

| Action | XP |
|---|---|
| Attend session | 50 |
| Attend event | 100 |
| Volunteer hour | 75 |
| Win a match | 150 |
| Weekly streak maintained | 50 |
| Referral who joins | 200 |
| MVP vote received | 20 |
| Trivia participation | 50 |
| Trivia night win | 300 |
| Manual award | admin-set |

Every award writes an immutable `xpLedger` row (amount, reason, source, awardedBy,
timestamp). XP is auditable and reversible.

### Levels
`Rookie` → `Starter` → `Regular` → `Veteran` → `Captain` → `Elite` → `Legend` (secret).
Thresholds editable by the President. Level-up triggers a full-screen takeover,
confetti, and a new avatar frame.

### Badges — fixed seeded set, not editable

`Early Bird` · `Team Player` · `Event Champion` · `Iron Streak` · `Night Owl` ·
`Comeback Kid` · `Volunteer Hero` · `Perfect Month` · `Trivia Master` ·
`Founding Member` · `New Recruit` · `Century Club`

Rarity: Common / Rare / Epic / Legendary, with distinct card treatments and a
holographic shine on Legendary. Admins can manually award or revoke a badge to a
member, but cannot create or edit badge definitions.

### Leaderboard
All-time · current season · this month · by department. Podium for top 3.
Rank-change animation on load. The viewer's own row is always highlighted.

### Streaks
- A week counts when the member completes at least one qualifying activity.
- Week runs **Saturday → Friday** (Egypt).
- **Freeze tokens:** 1 earned per 4 weeks, max 2 banked, auto-spent to save a streak.
- On a break: the stamp — *"You didn't QUIT. You paused. Line up again."* + a re-register CTA.
- Milestones at 4 / 8 / 12 / 16 weeks with XP multipliers.

### Seasons
Each semester is a season. Starting a new one archives the board into the Hall of Fame,
mints trophies for the top 3, and resets seasonal XP. **Lifetime XP never resets.**

---

## 8. Applications

### Public form (`/join`) — 5 steps, animated, draft saved locally

1. **Personal** — full name · MIU email · student ID · phone/WhatsApp · faculty · major ·
   academic year · date of birth · gender (optional) · **password + confirm**
2. **Department** — 1st / 2nd / 3rd choice · "would you accept a different department?"
3. **Sport background**
   - **Have you practiced any sport before? → Yes / No**
   - Yes → sports (multi-select + Other) · years of experience ·
     level (Casual / School team / Club team / Competitive) · still practicing · achievements
   - No → "interested in trying a sport with us?" multi-select → feeds recommendations
4. **Experience** — previous club/volunteering · skills multi-select · portfolio link · CV link
5. **Commitment** — hours per week · availability grid · why ActiveX · why this department ·
   how you heard about us · code of conduct

Submit → confirmation screen with a reference number. No confirmation email.

### Admin pipeline

Stages: `New` → `Under Review` → `Interview Scheduled` → `Interviewed` →
**decision: `Accepted` / `Rejected` / `Pending`**

Admin-filled fields on each applicant:
assigned reviewer · interview date/time · interviewer(s) · interview notes ·
scores for Communication / Commitment / Skills / Culture fit (1–5) ·
auto-averaged overall rating · assigned department (can override their choice) ·
internal tags · threaded private board comments · **decision** · decision reason
(required on reject).

**Who decides:** President, VP, Head, Co-Head.

On Accept: activate account, assign department, role `member`, grant `New Recruit`
badge, add to directory. On Reject: archive. On Pending: park.

Cycles: open/close recruitment windows, duplicate detection on student ID + email,
CSV export, funnel analytics.

---

## 9. Events & attendance

**Events** — title, type (training / match / social / workshop / volunteering / meeting),
date & time, venue + map link, capacity, cover image, description, tags, XP value.
Not department-scoped. Any board member (Co-Head and up) creates any event.
Recurring generation, duplicate, cancel, draft/publish.
Registration with open/close dates, capacity, waitlist + auto-promotion.

**Media** uploads happen inside the event editor and become that event's public gallery.
There is no separate media library.

**QR attendance**
- Each event has an event QR, displayable fullscreen at the door.
- Each member has a personal QR on their dashboard and ID card.
- Two modes: admin scans members, or members scan the event code.
- Server validates the time window and blocks duplicate check-ins.
- Manual check-in and override with a logged reason.
- Live roster count. XP awards automatically on check-in.

**Announcements** — body + image, target club-wide or specific departments,
pin, schedule, expiry, read receipts. In-app only.

---

## 10. Tournaments & leagues

Fully configurable. Open to everyone down to Co-Head.

- Create: name, sport, logo, season, **format** (single knockout / double elimination /
  round-robin league / groups → knockout), team size, max teams, registration window.
- Editable rules: points per win/draw/loss, tiebreaker order, group count,
  teams advancing, match duration, venues, rounds.
- Team registration: captain + roster + approval + roster lock date. Solo entry supported.
- Bracket & fixture generator with seeding (manual / random / by XP).
- Match entry: score, scorers, assists, cards, MVP, notes, photos,
  status (scheduled / in progress / finished / postponed).
- Standings and top scorers auto-computed from results.
- MVP voting window after a match, attendees only.
- Publish / unpublish.
- **ActiveX University League** gets a branded page each semester.

Scores are entered by an admin; public pages revalidate on load. No sockets.

---

## 11. Trivia — asynchronous

**Admin:** question bank (categories, difficulty) → create quiz with an
**opens-at / closes-at** window, per-attempt time limit, question count, points,
one attempt. Types: multiple choice, true/false, image-based, short text.

**Member:** quiz appears on the dashboard with a countdown → opens it, timer runs,
answers, submits → "Submitted, results after close." Score hidden until published.

**After close:** admin publishes results → speed-bonus scoring → leaderboard →
XP awarded → `Trivia Master` to the winner → members see their answers and the correct
ones. Cumulative **Trivia Cup** standings across the season.

Standard safeguards (shuffled order, answers withheld until close, one attempt) are
built in and not surfaced as a feature.

---

## 12. Sponsors

Tiered display (Title / Gold / Silver / Community) with size-differentiated cards.
Grayscale → color on hover. Member-only offer codes. Impression + click tracking.
Reorderable logo wall. `/sponsors` public page.

---

## 13. Admin dashboard modules

| # | Module | Access |
|---|---|---|
| 1 | Overview | Co-Head+ |
| 2 | Applications | Co-Head+ |
| 3 | Members | Co-Head+ view / Pres+VP modify |
| 4 | Roles & Departments | Pres + VP |
| 5 | Events & Sessions (incl. media upload) | Co-Head+ |
| 6 | Attendance / QR scanner | Co-Head+ |
| 7 | Announcements | Co-Head+ |
| 8 | Gamification | Co-Head+ / rules & seasons Pres only |
| 9 | Tournaments & Leagues | Co-Head+ |
| 10 | Trivia | Co-Head+ |
| 11 | Sponsors | Co-Head+ |
| 12 | Analytics | Co-Head+ |
| 13 | Audit log | Pres + VP |
| 14 | Settings | Pres |

**Removed by request:** Tasks, Reports, Media Library, badge creation/editing,
permission grants, all email.

---

## 14. Interaction & motion

Animated bolt draw-on + cursor-reactive particle field in the hero · staggered card
reveals · 3D tilt and glow on cards · magnetic buttons · XP counter roll-up with spark
burst · full-screen level-up takeover with confetti · badge flip reveal with holographic
shine on Legendary · leaderboard rank animation · animated bracket advancement ·
growing streak flame · skeleton loaders, never spinners · custom cursor with a lightning
trail on desktop · **dark mode** on `--ax-ink` · `prefers-reduced-motion` fallback on
everything · WCAG AA contrast · mobile-first PWA.

---

## 15. Data model (MongoDB)

`users` · `departments` · `applications` · `events` · `eventRegistrations` ·
`attendance` · `xpLedger` · `badges` (seeded) · `userBadges` · `streaks` ·
`announcements` · `announcementReads` · `tournaments` · `teams` · `matches` ·
`mvpVotes` · `quizzes` · `quizAttempts` · `sponsors` · `seasons` · `auditLog` · `settings`

---

## 16. Open items

- ~~Real logo files~~ — in `public/brand/`, wired into the header, hero, stamp panels and app icons
- Club photos, board names and photos, founding year, mission copy
- The actual sports ActiveX plays (the form ships with a sensible default list)
- Badge icon art
- Domain name
- `MONGODB_URI` for Atlas, and R2 credentials, in `.env.local`
