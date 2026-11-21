import type { Metadata } from "next";
import { BadgeCard } from "@/components/cards";
import { Card, Chip, PanelHead, Progress } from "@/components/ui";
import { PageHeader } from "@/components/page-header";
import { LevelRing, Flame } from "@/components/brand";
import { Counter, Reveal } from "@/components/motion";
import { requireAuth } from "@/lib/auth";
import { getDashboard } from "@/lib/member-queries";
import { getBadgesWithHolders } from "@/lib/queries";
import { DEFAULT_LEVELS, STREAK_MILESTONES } from "@/lib/constants";
import { compactNumber, readableColor } from "@/lib/utils";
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
      <PageHeader
        eyebrow="Dashboard"
        title="Progress"
        description="Your level, streak and every badge — earned and still locked."
        className="py-0 pb-7 sm:py-0 sm:pb-8"
      />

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
              <span className="ax-figure text-3xl" style={{ color: readableColor(data.level.level.color) }}>
                {data.level.progress}%
              </span>
              <span className="ax-label mt-1 text-[9px] text-[var(--text-muted)]">to next</span>
            </LevelRing>

            <div className="min-w-0 flex-1 text-center sm:text-left">
              <p className="ax-label text-[10px] text-[var(--text-muted)]">Current level</p>
              <h2
                className="mt-2 font-display text-5xl leading-[0.9]"
                style={{ color: readableColor(data.level.level.color) }}
              >
                {data.level.level.name}
              </h2>
              <p className="mt-2 text-sm text-[var(--text-muted)]">
                <Counter to={data.member.xpLifetime} /> lifetime XP
                {data.level.next && (
                  <>
                    {" · "}
                    {data.level.xpToNext.toLocaleString()} more to reach{" "}
                    <span className="font-semibold" style={{ color: readableColor(data.level.next.color) }}>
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
                  className="min-w-28 flex-1 border-2 p-3 text-center transition-opacity"
                  style={{
                    borderColor: reached
                      ? `color-mix(in srgb, ${lvl.color} 50%, transparent)`
                      : "var(--border)",
                    background: reached
                      ? `color-mix(in srgb, ${lvl.color} 8%, transparent)`
                      : undefined,
                  }}
                >
                  <p className="font-display text-lg leading-none" style={{ color: reached ? readableColor(lvl.color) : "var(--text-muted)" }}>
                    {lvl.name}
                  </p>
                  <p className="ax-figure mt-1.5 text-xs text-[var(--text-muted)]">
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
          <PanelHead
            title="Participation streak"
            icon={<Flame weeks={data.member.streakWeeks} size={22} />}
            action={
              <span className="ax-label shrink-0 text-[10px] text-[var(--text-muted)]">
                Longest {data.member.longestStreak} weeks
              </span>
            }
          />

          <p className="ax-figure text-6xl">
            {data.member.streakWeeks}
            <span className="ax-label ml-2.5 align-top text-[11px] text-[var(--text-muted)]">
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
              <Progress
                label={`Streak towards ${nextMilestone.weeks} weeks`}
                value={(data.member.streakWeeks / nextMilestone.weeks) * 100}
              />
            </div>
          )}

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="border-2 border-[var(--border)] bg-[var(--bg-subtle)] p-4">
              <p className="ax-label text-[10px] text-[var(--text-muted)]">Freeze tokens</p>
              <p className="ax-figure mt-2 text-4xl">{data.member.freezeTokens}</p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Earned one per four weeks, max two. Spent automatically to save a streak during a
                quiet week.
              </p>
            </div>
            <div className="border-2 border-[var(--border)] bg-[var(--bg-subtle)] p-4">
              <p className="ax-label text-[10px] text-[var(--text-muted)]">How it works</p>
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
        <PanelHead
          title="Badges"
          action={
            <span className="ax-label shrink-0 text-[10px] text-[var(--text-muted)]">
              {data.badges.length} of {badges.length} unlocked
            </span>
          }
        />
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
          {badges.map((b) => (
            <BadgeCard key={b.slug} badge={b} />
          ))}
        </div>
      </Reveal>
    </div>
  );
}
