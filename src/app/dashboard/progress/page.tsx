import type { Metadata } from "next";
import { BadgeCard } from "@/components/cards";
import { Card, Chip, Progress } from "@/components/ui";
import { LevelRing, Flame } from "@/components/brand";
import { Counter, Reveal } from "@/components/motion";
import { requireAuth } from "@/lib/auth";
import { getDashboard } from "@/lib/member-queries";
import { getBadgesWithHolders } from "@/lib/queries";
import { DEFAULT_LEVELS, STREAK_MILESTONES } from "@/lib/constants";
import { compactNumber } from "@/lib/utils";
import type { BadgeVM } from "@/lib/types";

export const metadata: Metadata = { title: "Progress" };
export const dynamic = "force-dynamic";

export default async function ProgressPage() {
  const session = await requireAuth();
  const [data, allBadges] = await Promise.all([getDashboard(session.sub), getBadgesWithHolders()]);

  const earned = new Set(data.badges.map((b) => b.slug));
  const badges: BadgeVM[] = allBadges.map((b) => ({ ...b, earned: earned.has(b.slug) }));
  const nextMilestone = STREAK_MILESTONES.find((m) => m.weeks > data.member.streakWeeks);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-extrabold sm:text-3xl">Progress</h1>
        <p className="mt-1.5 text-sm text-[var(--text-muted)]">
          Your level, streak and every badge — earned and still locked.
        </p>
      </div>

      {/* Level ladder */}
      <Reveal>
        <Card className="p-6">
          <div className="flex flex-col items-center gap-6 sm:flex-row">
            <LevelRing
              progress={data.level.progress}
              size={128}
              stroke={10}
              color={data.level.level.color}
            >
              <span
                className="font-display text-2xl font-extrabold"
                style={{ color: data.level.level.color }}
              >
                {data.level.progress}%
              </span>
              <span className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                to next
              </span>
            </LevelRing>

            <div className="min-w-0 flex-1 text-center sm:text-left">
              <p className="text-xs uppercase tracking-wider text-[var(--text-muted)]">
                Current level
              </p>
              <h2
                className="mt-1 font-display text-3xl font-extrabold"
                style={{ color: data.level.level.color }}
              >
                {data.level.level.name}
              </h2>
              <p className="mt-2 text-sm text-[var(--text-muted)]">
                <Counter to={data.member.xpLifetime} /> lifetime XP
                {data.level.next && (
                  <>
                    {" · "}
                    {data.level.xpToNext.toLocaleString()} more to reach{" "}
                    <span className="font-semibold" style={{ color: data.level.next.color }}>
                      {data.level.next.name}
                    </span>
                  </>
                )}
              </p>
            </div>
          </div>

          <div className="no-scrollbar mt-7 flex gap-2 overflow-x-auto">
            {DEFAULT_LEVELS.map((lvl, i) => {
              const reached = data.member.xpLifetime >= lvl.minXp;
              return (
                <div
                  key={lvl.key}
                  className="min-w-28 flex-1 rounded-xl border p-3 text-center transition-opacity"
                  style={{
                    borderColor: reached
                      ? `color-mix(in srgb, ${lvl.color} 50%, transparent)`
                      : "var(--border)",
                    opacity: reached ? 1 : 0.5,
                    background: reached
                      ? `color-mix(in srgb, ${lvl.color} 8%, transparent)`
                      : undefined,
                  }}
                >
                  <p className="font-display text-sm font-bold" style={{ color: lvl.color }}>
                    {lvl.name}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                    {compactNumber(lvl.minXp)} XP
                  </p>
                  {i === data.level.index && (
                    <Chip color={lvl.color} className="mx-auto mt-1.5">
                      You
                    </Chip>
                  )}
                </div>
              );
            })}
          </div>
        </Card>
      </Reveal>

      {/* Streak */}
      <Reveal delay={0.05}>
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display font-bold">
              <Flame weeks={data.member.streakWeeks} size={22} />
              Participation streak
            </h2>
            <span className="text-sm text-[var(--text-muted)]">
              Longest: {data.member.longestStreak} weeks
            </span>
          </div>

          <p className="mt-4 font-display text-4xl font-extrabold tabular-nums">
            {data.member.streakWeeks}
            <span className="ml-2 text-lg font-bold text-[var(--text-muted)]">
              {data.member.streakWeeks === 1 ? "week" : "weeks"}
            </span>
          </p>

          {nextMilestone && (
            <div className="mt-5">
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <span className="text-[var(--text-muted)]">
                  Next milestone: {nextMilestone.label} at {nextMilestone.weeks} weeks
                </span>
                <span className="font-semibold">×{nextMilestone.multiplier} XP</span>
              </div>
              <Progress value={(data.member.streakWeeks / nextMilestone.weeks) * 100} />
            </div>
          )}

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl bg-[var(--bg-subtle)] p-4">
              <p className="text-xs uppercase tracking-wider text-[var(--text-muted)]">
                Freeze tokens
              </p>
              <p className="mt-1 font-display text-2xl font-extrabold">
                {data.member.freezeTokens}
              </p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Earned one per four weeks, max two. Spent automatically to save a streak during a
                quiet week.
              </p>
            </div>
            <div className="rounded-xl bg-[var(--bg-subtle)] p-4">
              <p className="text-xs uppercase tracking-wider text-[var(--text-muted)]">
                How it works
              </p>
              <p className="mt-2 text-xs leading-relaxed text-[var(--text-muted)]">
                One qualifying activity a week keeps the streak alive. The week runs Saturday to
                Friday. Miss one with no freeze banked and it resets — but your lifetime XP and
                badges never do.
              </p>
            </div>
          </div>
        </Card>
      </Reveal>

      {/* Badges */}
      <Reveal delay={0.1}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-lg font-bold">Badges</h2>
          <span className="text-sm text-[var(--text-muted)]">
            {data.badges.length} of {badges.length} unlocked
          </span>
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
          {badges.map((b) => (
            <BadgeCard key={b.slug} badge={b} />
          ))}
        </div>
      </Reveal>
    </div>
  );
}
