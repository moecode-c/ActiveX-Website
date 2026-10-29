import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  Flame,
  HeartHandshake,
  Trophy,
  Users,
  Zap,
} from "lucide-react";
import { Hero } from "@/components/home/hero";
import { EventCard, BadgeCard, SponsorCard } from "@/components/cards";
import { Button, Card, Chip } from "@/components/ui";
import { Counter, Reveal, Stagger, StaggerItem } from "@/components/motion";
import { LevelRing } from "@/components/brand";
import { getSession } from "@/lib/auth";
import {
  getBadgesWithHolders,
  getClubStats,
  getDepartments,
  getLeaderboard,
  getSponsors,
  getTournaments,
  getUpcomingEvents,
} from "@/lib/queries";
import { DEFAULT_LEVELS, CLUB } from "@/lib/constants";
import { compactNumber } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [session, stats, events, leaders, badges, sponsors, departments, tournaments] =
    await Promise.all([
      getSession(),
      getClubStats(),
      getUpcomingEvents(3),
      getLeaderboard({ limit: 5 }),
      getBadgesWithHolders(),
      getSponsors(),
      getDepartments(),
      getTournaments(),
    ]);

  const league = tournaments[0];

  const statTiles = [
    { label: "Active members", value: stats.members, icon: Users, color: "#203FD7" },
    { label: "Events this season", value: stats.eventsThisSeason, icon: CalendarDays, color: "#2F8FD8" },
    { label: "Volunteer hours", value: stats.volunteerHours, icon: HeartHandshake, color: "#4C9F70" },
    { label: "XP awarded", value: stats.xpAwarded, icon: Zap, color: "#FED501" },
  ];

  return (
    <>
      <Hero signedIn={Boolean(session)} />

      {/* ── Stats ─────────────────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <Card className="grid grid-cols-2 divide-x divide-y divide-[var(--border)] overflow-hidden md:grid-cols-4 md:divide-y-0">
          {statTiles.map(({ label, value, icon: Icon, color }) => (
            <div key={label} className="flex items-center gap-3 p-5">
              <span
                className="flex size-10 shrink-0 items-center justify-center rounded-xl"
                style={{ background: `color-mix(in srgb, ${color} 14%, transparent)`, color }}
              >
                <Icon className="size-5" />
              </span>
              <div className="min-w-0">
                <p className="font-display text-2xl font-extrabold leading-none">
                  <Counter to={value} />
                  {label === "XP awarded" && "+"}
                </p>
                <p className="mt-1 truncate text-xs text-[var(--text-muted)]">{label}</p>
              </div>
            </div>
          ))}
        </Card>
      </section>

      {/* ── Upcoming events ───────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <Reveal className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <Chip color="#203FD7" dot>
              What&apos;s next
            </Chip>
            <h2 className="mt-3 font-display text-3xl font-extrabold sm:text-4xl">
              Upcoming sessions
            </h2>
            <p className="mt-2 max-w-md text-[var(--text-muted)]">
              Register, show up, scan in. Every check-in adds XP and keeps your streak alive.
            </p>
          </div>
          <Link href="/events">
            <Button variant="outline" icon={<ArrowRight className="size-4" />}>
              All events
            </Button>
          </Link>
        </Reveal>

        <Stagger className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((e) => (
            <StaggerItem key={e._id}>
              <EventCard event={e} />
            </StaggerItem>
          ))}
        </Stagger>
      </section>

      {/* ── Gamification ──────────────────────────────────── */}
      <section className="relative overflow-hidden border-y border-[var(--border)] bg-[var(--bg-subtle)] py-20">
        <div className="ax-grid-bg absolute inset-0 opacity-30" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
          <Reveal className="mx-auto max-w-2xl text-center">
            <Chip color="#FED501" dot className="mx-auto">
              Gamification
            </Chip>
            <h2 className="mt-3 font-display text-3xl font-extrabold sm:text-4xl">
              Showing up is the game
            </h2>
            <p className="mt-3 text-[var(--text-muted)]">
              Earn XP for every session, volunteering hour and win. Unlock badges, hold your
              streak, and climb from Rookie to Elite.
            </p>
          </Reveal>

          {/* Level ladder */}
          <Reveal delay={0.1} className="mt-12">
            <div className="no-scrollbar flex gap-3 overflow-x-auto pb-2">
              {DEFAULT_LEVELS.slice(0, 6).map((lvl, i) => (
                <Card key={lvl.key} className="min-w-44 flex-1 p-5 text-center">
                  <LevelRing
                    progress={100}
                    size={64}
                    stroke={5}
                    color={lvl.color}
                    className="mx-auto"
                  >
                    <span className="font-display text-sm font-extrabold">{i + 1}</span>
                  </LevelRing>
                  <p className="mt-3 font-display text-sm font-bold" style={{ color: lvl.color }}>
                    {lvl.name}
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                    {compactNumber(lvl.minXp)} XP
                  </p>
                </Card>
              ))}
            </div>
          </Reveal>

          {/* Badges + leaderboard */}
          <div className="mt-10 grid gap-6 lg:grid-cols-[1.3fr_1fr]">
            <Reveal delay={0.15}>
              <h3 className="mb-4 font-display text-lg font-bold">Badges to unlock</h3>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                {badges.slice(0, 8).map((b) => (
                  <BadgeCard key={b.slug} badge={b} locked={false} />
                ))}
              </div>
            </Reveal>

            <Reveal delay={0.2}>
              <h3 className="mb-4 font-display text-lg font-bold">Top of the board</h3>
              <Card className="divide-y divide-[var(--border)]">
                {leaders.map((l) => (
                  <div key={l._id} className="flex items-center gap-3 p-3.5">
                    <span
                      className="flex size-7 shrink-0 items-center justify-center rounded-lg font-display text-xs font-bold"
                      style={{
                        background:
                          l.rank <= 3 ? ["#FED501", "#C0C7D6", "#CD7F32"][l.rank - 1] : "var(--bg-subtle)",
                        color: l.rank <= 3 ? "#0B1033" : "var(--text-muted)",
                      }}
                    >
                      {l.rank}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{l.name}</span>
                      {l.department && (
                        <span className="text-[11px] text-[var(--text-muted)]">{l.department}</span>
                      )}
                    </span>
                    <span className="flex items-center gap-1 text-xs font-bold tabular-nums">
                      <Flame className="size-3.5 text-orange-500" />
                      {l.streakWeeks ?? 0}w
                    </span>
                    <span className="font-display text-sm font-bold tabular-nums">
                      {compactNumber(l.xpSeason)}
                    </span>
                  </div>
                ))}
                <Link
                  href="/leaderboard"
                  className="flex items-center justify-center gap-1.5 p-3.5 text-sm font-medium text-ax-blue transition-colors hover:bg-[var(--bg-subtle)] dark:text-ax-yellow"
                >
                  Full leaderboard <ArrowRight className="size-3.5" />
                </Link>
              </Card>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ── League ────────────────────────────────────────── */}
      {league && (
        <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
          <Reveal>
            <Card className="relative overflow-hidden">
              <div
                className="absolute inset-0 opacity-90"
                style={{
                  background:
                    "linear-gradient(120deg, #203FD7 0%, #1B35B5 45%, #162B93 100%)",
                }}
              />
              <div className="ax-grid-bg absolute inset-0 opacity-10" />
              <div className="relative grid gap-8 p-8 text-white sm:p-12 lg:grid-cols-[1.2fr_1fr] lg:items-center">
                <div>
                  <Chip className="border-white/25 bg-white/15 text-white">
                    <Trophy className="size-3" />
                    {league.sport}
                  </Chip>
                  <h2 className="mt-4 font-display text-3xl font-extrabold sm:text-4xl">
                    {league.name}
                  </h2>
                  <p className="mt-3 max-w-md text-white/80">{league.description}</p>
                  <div className="mt-7 flex flex-wrap gap-3">
                    <Link href={`/league/${league.slug}`}>
                      <Button variant="spark" icon={<ArrowRight className="size-4" />}>
                        View standings
                      </Button>
                    </Link>
                    <Link href="/league">
                      <Button
                        variant="outline"
                        className="border-white/30 text-white hover:bg-white/10"
                      >
                        All tournaments
                      </Button>
                    </Link>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  {[
                    { label: "Format", value: league.format === "league" ? "League" : "Knockout" },
                    { label: "Teams", value: league.maxTeams },
                    { label: "Squad", value: `${league.teamSize}-a-side` },
                  ].map((s) => (
                    <div
                      key={s.label}
                      className="rounded-xl border border-white/15 bg-white/10 p-4 text-center backdrop-blur"
                    >
                      <p className="font-display text-xl font-extrabold">{s.value}</p>
                      <p className="mt-1 text-[11px] uppercase tracking-wider text-white/65">
                        {s.label}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </Card>
          </Reveal>
        </section>
      )}

      {/* ── Departments ───────────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6">
        <Reveal className="mb-8 text-center">
          <Chip color="#7C5CD6" dot className="mx-auto">
            Six departments
          </Chip>
          <h2 className="mt-3 font-display text-3xl font-extrabold sm:text-4xl">
            Find where you fit
          </h2>
        </Reveal>

        <Stagger className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {departments.map((d) => (
            <StaggerItem key={d._id}>
              <Card interactive className="h-full p-5">
                <span
                  className="inline-block size-2.5 rounded-full"
                  style={{ background: d.color }}
                />
                <h3 className="mt-3 font-display text-lg font-bold">{d.name}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--text-muted)]">
                  {d.description}
                </p>
                <p className="mt-4 text-xs font-medium text-[var(--text-muted)]">
                  {d.memberCount} members
                </p>
              </Card>
            </StaggerItem>
          ))}
        </Stagger>
      </section>

      {/* ── Sponsors ──────────────────────────────────────── */}
      <section className="border-t border-[var(--border)] bg-[var(--bg-subtle)] py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <Reveal className="mb-8 text-center">
            <h2 className="font-display text-2xl font-extrabold">Backed by</h2>
            <p className="mt-2 text-sm text-[var(--text-muted)]">
              Partners who keep ActiveX on the field.
            </p>
          </Reveal>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {sponsors.slice(0, 6).map((s) => (
              <SponsorCard key={s._id} sponsor={s} signedIn={Boolean(session)} />
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ───────────────────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <Reveal>
          <Card className="relative overflow-hidden p-10 text-center sm:p-16">
            <div
              className="absolute inset-0 -z-10"
              style={{
                background:
                  "radial-gradient(ellipse at 50% 120%, rgba(254,213,1,0.22), transparent 60%)",
              }}
            />
            <h2 className="font-display text-3xl font-extrabold sm:text-5xl">
              {CLUB.tagline}
            </h2>
            <p className="mx-auto mt-4 max-w-md text-[var(--text-muted)]">
              Applications are open. Pick a department, tell us your sport, and line up again.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link href="/join">
                <Button size="lg" variant="spark" icon={<ArrowRight className="size-4" />}>
                  Apply to join
                </Button>
              </Link>
              <Link href="/about">
                <Button size="lg" variant="outline">
                  Learn more
                </Button>
              </Link>
            </div>
          </Card>
        </Reveal>
      </section>
    </>
  );
}
