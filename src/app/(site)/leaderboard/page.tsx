import type { Metadata } from "next";
import { Flame, Trophy, Users, Zap } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { LeaderboardView } from "@/components/leaderboard";
import { Card } from "@/components/ui";
import { Counter, Reveal } from "@/components/motion";
import { getDepartments, getLeaderboard, getClubStats, getActiveSeason } from "@/lib/queries";
import { getSession } from "@/lib/auth";
import { compactNumber } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Leaderboard",
  description: "Who is showing up the most at ActiveX this season.",
};

export const dynamic = "force-dynamic";

export default async function LeaderboardPage() {
  const [season, lifetime, departments, stats, session, activeSeason] = await Promise.all([
    getLeaderboard({ scope: "season", limit: 100 }),
    getLeaderboard({ scope: "lifetime", limit: 100 }),
    getDepartments(),
    getClubStats(),
    getSession(),
    getActiveSeason(),
  ]);

  const topStreak = [...season].sort((a, b) => (b.streakWeeks ?? 0) - (a.streakWeeks ?? 0))[0];

  const tiles = [
    { label: "Members ranked", value: season.length, icon: Users, color: "#203FD7" },
    { label: "XP this season", value: stats.xpAwarded, icon: Zap, color: "#FED501" },
    {
      label: "Longest streak",
      value: topStreak?.streakWeeks ?? 0,
      suffix: " weeks",
      icon: Flame,
      color: "#FF4D2D",
    },
    { label: "Tournaments", value: stats.tournaments, icon: Trophy, color: "#7C5CD6" },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 pb-20 sm:px-6">
      <PageHeader
        eyebrow={activeSeason ? activeSeason.name : "Current season"}
        title="Leaderboard"
        description="XP comes from attending, volunteering, winning and trivia. Seasonal XP resets each semester — lifetime XP never does."
      />

      <Reveal>
        <Card className="mb-8 grid grid-cols-2 divide-x divide-y divide-[var(--border)] overflow-hidden md:grid-cols-4 md:divide-y-0">
          {tiles.map(({ label, value, suffix, icon: Icon, color }) => (
            <div key={label} className="flex items-center gap-3 p-5">
              <span
                className="flex size-10 shrink-0 items-center justify-center rounded-xl"
                style={{ background: `color-mix(in srgb, ${color} 14%, transparent)`, color }}
              >
                <Icon className="size-5" />
              </span>
              <div className="min-w-0">
                <p className="font-display text-2xl font-extrabold leading-none">
                  {value > 9999 ? compactNumber(value) : <Counter to={value} />}
                  {suffix}
                </p>
                <p className="mt-1 truncate text-xs text-[var(--text-muted)]">{label}</p>
              </div>
            </div>
          ))}
        </Card>
      </Reveal>

      <LeaderboardView
        season={season}
        lifetime={lifetime}
        departments={departments.map((d) => ({ name: d.name, color: d.color }))}
        currentUserId={session?.sub}
      />
    </div>
  );
}
