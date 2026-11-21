import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { Hero } from "@/components/home/hero";
import { EventCard, BadgeCard, SponsorCard } from "@/components/cards";
import { Button } from "@/components/ui";
import { Reveal, Stagger, StaggerItem } from "@/components/motion";
import { HazardRule, Marquee, Score, SectionHeading, Spotlight } from "@/components/kinetic";
import { Stamp } from "@/components/brand";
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
import { compactNumber, readableColor } from "@/lib/utils";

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

  return (
    <>
      <Hero signedIn={Boolean(session)} />

      {/* ── 01 Scoreboard ──────────────────────────────────── */}
      <section className="border-b-2 border-[var(--border)] bg-[var(--bg-elevated)]">
        <div className="mx-auto grid max-w-7xl grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Active members", value: stats.members, suffix: "" },
            { label: "Sessions run", value: stats.eventsThisSeason, suffix: "" },
            { label: "Volunteer hours", value: stats.volunteerHours, suffix: "" },
            { label: "XP awarded", value: stats.xpAwarded, suffix: "+" },
          ].map((s, i) => (
            <div
              key={s.label}
              className={`group relative px-5 py-8 sm:px-8 sm:py-10 ${
                i % 2 === 0 ? "border-r-2" : ""
              } ${i < 2 ? "border-b-2 lg:border-b-0" : ""} ${
                i === 2 ? "lg:border-r-2" : ""
              } border-[var(--border)] lg:border-r-2 lg:last:border-r-0`}
            >
              <span
                aria-hidden
                className="ax-stripes absolute inset-x-0 bottom-0 h-0 text-ax-yellow/70 transition-[height] duration-300 group-hover:h-full"
              />
              <p className="ax-figure relative text-5xl sm:text-6xl">
                <Score to={s.value} suffix={s.suffix} />
              </p>
              <p className="ax-label relative mt-3 text-[11px] text-[var(--text-muted)]">
                {s.label}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* ── 02 Sessions ────────────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28">
        <Reveal>
          <SectionHeading
            index="01"
            kicker="What's next"
            title={
              <>
                Upcoming
                <br />
                sessions
              </>
            }
            description="Register, show up, scan in. Every check-in adds XP and keeps your streak alive."
            action={
              <Link href="/events">
                <Button variant="outline" icon={<ArrowRight className="size-4" />}>
                  All events
                </Button>
              </Link>
            }
          />
        </Reveal>

        <Stagger className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {events.map((e) => (
            <StaggerItem key={e._id}>
              <EventCard event={e} />
            </StaggerItem>
          ))}
        </Stagger>
      </section>

      {/* ── 03 The XP system ───────────────────────────────── */}
      <section className="relative overflow-hidden border-y-2 border-[var(--border)] bg-[var(--bg-subtle)]">
        <div className="ax-grid-bg absolute inset-0" aria-hidden />

        <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28">
          <Reveal>
            <SectionHeading
              index="02"
              kicker="The system"
              title={
                <>
                  Showing up
                  <br />
                  is the game
                </>
              }
              description="Earn XP for every session, volunteering hour and win. Hold your streak, unlock badges, and work up from Rookie to Elite."
            />
          </Reveal>

          {/* Level track */}
          <Reveal delay={0.08}>
            <div className="no-scrollbar -mx-4 overflow-x-auto px-4 pb-2">
              <div className="flex min-w-max items-stretch">
                {DEFAULT_LEVELS.slice(0, 6).map((lvl, i) => (
                  <div
                    key={lvl.key}
                    className="group relative w-44 shrink-0 border-2 border-r-0 border-[var(--border)] bg-[var(--bg-elevated)] p-5 last:border-r-2"
                  >
                    <span
                      aria-hidden
                      className="absolute inset-x-0 top-0 h-2 transition-all duration-300 group-hover:h-full group-hover:opacity-15"
                      style={{ background: lvl.color }}
                    />
                    <p className="ax-label relative text-[10px] text-[var(--text-muted)]">
                      Tier {String(i + 1).padStart(2, "0")}
                    </p>
                    <p className="relative mt-2 font-display text-2xl leading-none">{lvl.name}</p>
                    <p className="ax-figure relative mt-3 text-sm text-[var(--text-muted)]">
                      {compactNumber(lvl.minXp)} XP
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </Reveal>

          {/* Badges + board */}
          <div className="mt-14 grid gap-10 lg:grid-cols-[1.35fr_1fr]">
            <Reveal delay={0.12}>
              <div className="mb-5 flex items-center gap-3">
                <h3 className="font-display text-2xl">Badges to unlock</h3>
                <span className="h-0.5 flex-1 bg-[var(--border)]" />
              </div>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                {badges.slice(0, 8).map((b) => (
                  <BadgeCard key={b.slug} badge={b} locked={false} />
                ))}
              </div>
            </Reveal>

            <Reveal delay={0.18}>
              <div className="mb-5 flex items-center gap-3">
                <h3 className="font-display text-2xl">Top of the board</h3>
                <span className="h-0.5 flex-1 bg-[var(--border)]" />
              </div>

              <div className="border-2 border-[var(--border)] bg-[var(--bg-elevated)]">
                {leaders.map((l, i) => (
                  <div
                    key={l._id}
                    className="group flex items-center gap-4 border-b-2 border-[var(--border)] px-4 py-3 transition-colors last:border-b-0 hover:bg-ax-yellow"
                  >
                    <span
                      className={`ax-figure w-8 text-2xl ${
                        i === 0 ? "text-ax-blue dark:text-ax-blue-300" : "text-[var(--text-muted)]"
                      } group-hover:text-ax-ink`}
                    >
                      {String(l.rank).padStart(2, "0")}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-condensed text-base font-semibold">
                        {l.name}
                      </span>
                      {l.department && (
                        <span className="ax-label text-[9px] text-[var(--text-muted)] group-hover:text-ax-ink/70">
                          {l.department}
                        </span>
                      )}
                    </span>
                    <span className="ax-figure text-lg">{compactNumber(l.xpSeason)}</span>
                  </div>
                ))}
                <Link
                  href="/leaderboard"
                  className="ax-label flex items-center justify-center gap-2 bg-ax-ink py-3.5 text-[11px] text-ax-paper transition-colors hover:bg-ax-blue"
                >
                  Full leaderboard <ArrowRight className="size-3.5" />
                </Link>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ── 04 League ──────────────────────────────────────── */}
      {league && (
        <section className="relative overflow-hidden bg-ax-ink text-ax-paper">
          <Spotlight className="ax-grain">
            <div aria-hidden className="ax-stripes-diagonal absolute inset-0 text-white/[0.05]" />

            <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28">
              <SectionHeading
                index="03"
                kicker="Compete"
                tone="paper"
                title={league.name}
                description={league.description}
                action={
                  <Link href={`/league/${league.slug}`}>
                    <Button variant="spark" size="lg" icon={<ArrowRight className="size-4" />}>
                      View standings
                    </Button>
                  </Link>
                }
              />

              <div className="mt-12 grid gap-px border-2 border-white/20 bg-white/20 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  { label: "Sport", value: league.sport },
                  { label: "Format", value: league.format === "league" ? "League" : "Knockout" },
                  { label: "Teams", value: String(league.maxTeams) },
                  { label: "Squad", value: `${league.teamSize}-a-side` },
                ].map((s) => (
                  <div key={s.label} className="bg-ax-ink px-6 py-7">
                    <p className="ax-label text-[10px] text-white/45">{s.label}</p>
                    <p className="ax-figure mt-2.5 text-3xl text-ax-yellow">{s.value}</p>
                  </div>
                ))}
              </div>
            </div>
          </Spotlight>
          <HazardRule height={8} />
        </section>
      )}

      {/* ── 05 Departments ─────────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28">
        <Reveal>
          <SectionHeading
            index="04"
            kicker={`${departments.length} departments`}
            title="Find where you fit"
            description="Every department does the same kind of work on the platform. Pick where your skills land."
          />
        </Reveal>

        <div className="border-t-2 border-[var(--border)]">
          {departments.map((d, i) => (
            <Reveal key={d._id} delay={i * 0.04}>
              <Link href="/join" className="group block">
                <div className="relative flex items-center gap-6 overflow-hidden border-b-2 border-[var(--border)] px-2 py-7 transition-colors sm:px-5">
                  <span
                    aria-hidden
                    className="absolute inset-y-0 left-0 w-0 transition-[width] duration-300 ease-out group-hover:w-full"
                    style={{ background: d.color, opacity: 0.12 }}
                  />
                  <span
                    className="ax-figure relative w-14 shrink-0 text-3xl sm:text-4xl"
                    style={{ color: readableColor(d.color) }}
                  >
                    {String(i + 1).padStart(2, "0")}
                  </span>

                  <div className="relative min-w-0 flex-1">
                    <h3 className="font-display text-2xl leading-none sm:text-3xl">{d.name}</h3>
                    <p className="mt-2 max-w-xl text-sm text-[var(--text-muted)]">{d.description}</p>
                  </div>

                  <span className="ax-label relative hidden shrink-0 text-[10px] text-[var(--text-muted)] sm:block">
                    {d.memberCount} members
                  </span>
                  <ArrowUpRight className="relative size-6 shrink-0 transition-transform duration-200 group-hover:-translate-y-1 group-hover:translate-x-1" />
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ── 06 Sponsors ────────────────────────────────────── */}
      <section className="border-y-2 border-[var(--border)] bg-[var(--bg-subtle)] py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-8 flex items-center gap-4">
            <span className="ax-label text-[11px] text-[var(--text-muted)]">Backed by</span>
            <span className="h-0.5 flex-1 bg-[var(--border)]" />
            <Link href="/sponsors" className="ax-label text-[11px] text-ax-blue dark:text-ax-blue-300 hover:underline">
              All partners
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {sponsors.slice(0, 6).map((s) => (
              <SponsorCard key={s._id} sponsor={s} signedIn={Boolean(session)} />
            ))}
          </div>
        </div>
      </section>

      {/* ── 07 Closer ──────────────────────────────────────── */}
      <section className="relative overflow-hidden bg-ax-ink text-ax-paper">
        <Spotlight className="ax-grain" color="rgba(254,213,1,0.2)">
          <div aria-hidden className="ax-stripes-diagonal absolute inset-0 text-white/[0.05]" />

          <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-24 sm:px-6 sm:py-32 lg:grid-cols-[1fr_auto]">
            <div>
              {/* The slogan is the hero headline now, so the closer makes the ask
                  instead of repeating it. */}
              <h2 className="font-display text-[clamp(2.75rem,8vw,6rem)] leading-[0.85]">
                Ready when
                <br />
                <span className="text-ax-yellow">you are.</span>
              </h2>
              <p className="mt-8 max-w-md text-lg text-white/70">
                Applications are open. Pick a department, tell us your sport, and line up again.
              </p>
              <div className="mt-10 flex flex-wrap gap-4">
                <Link href="/join">
                  <Button size="lg" variant="spark" icon={<ArrowRight className="size-4" />}>
                    Apply to join
                  </Button>
                </Link>
                <Link href="/about">
                  <Button
                    size="lg"
                    variant="outline"
                    className="border-white/70 text-white hover:bg-white hover:text-ax-ink"
                  >
                    Our story
                  </Button>
                </Link>
              </div>
            </div>

            <div className="mx-auto hidden lg:block" style={{ animation: "var(--animate-float)" }}>
              <Stamp size={320} />
            </div>
          </div>
        </Spotlight>

        <div className="border-t-2 border-ax-yellow">
          <Marquee
            className="ax-label py-3 text-[13px] text-ax-yellow"
            items={Array.from({ length: 6 }, () => CLUB.subTagline)}
            speed="slow"
            separator={<span className="text-white/30">✦</span>}
          />
        </div>
      </section>
    </>
  );
}
