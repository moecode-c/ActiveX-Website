import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CalendarDays, HeartHandshake, Trophy, Zap } from "lucide-react";
import { BadgeCard } from "@/components/cards";
import { Avatar, Card, Chip } from "@/components/ui";
import { Flame, LevelRing } from "@/components/brand";
import { Counter, Reveal } from "@/components/motion";
import { getPublicProfile } from "@/lib/member-queries";
import { DELEGATE, ROLE_LABEL, isDelegateTrack, type Role } from "@/lib/constants";
import { formatDate } from "@/lib/utils";
import type { BadgeVM } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string }>;
}): Promise<Metadata> {
  const { username } = await params;
  const data = await getPublicProfile(username);
  if (!data) return { title: "Member not found" };
  const member = data.member as { name?: string };
  return { title: member.name ?? "Member" };
}

export default async function ProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const data = await getPublicProfile(username);
  if (!data) notFound();

  const member = data.member as {
    name: string;
    username: string;
    avatar?: string;
    role: string;
    membership?: string;
    departmentName?: string | null;
    departmentColor?: string;
    xpLifetime: number;
    xpSeason: number;
    streakWeeks: number;
    longestStreak: number;
    attendanceCount: number;
    volunteerHours: number;
    joinedAt: string;
    bio?: string;
  };
  const level = data.level as ReturnType<typeof import("@/lib/constants").levelFor>;
  const badges = data.badges as BadgeVM[];
  const rank = data.rank as number;

  const stats = [
    { label: "Check-ins", value: member.attendanceCount, icon: CalendarDays, color: "#203FD7" },
    { label: "Volunteer hours", value: member.volunteerHours, icon: HeartHandshake, color: "#4C9F70" },
    { label: "Badges", value: badges.length, icon: Trophy, color: "#7C5CD6" },
    { label: "Season XP", value: member.xpSeason, icon: Zap, color: "#FED501" },
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 pb-20 sm:px-6">
      <Reveal className="pt-10">
        <Card className="relative overflow-hidden">
          <div
            className="absolute inset-0 bg-ax-ink"
          />
          <div className="ax-stripes-diagonal absolute inset-0 text-white/[0.06]" />

          <div className="relative flex flex-col items-center gap-6 p-8 text-center text-white sm:flex-row sm:items-start sm:text-left sm:p-10">
            <LevelRing
              progress={level.progress}
              size={128}
              stroke={9}
              color={level.level.color}
              className="shrink-0"
            >
              <Avatar name={member.name} src={member.avatar} size={94} />
            </LevelRing>

            <div className="min-w-0 flex-1">
              <h1 className="font-display text-3xl font-extrabold">{member.name}</h1>
              <p className="mt-1 text-white/60">@{member.username}</p>

              <div className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
                <Chip className="border-white/25 bg-white/15 text-white">
                  {ROLE_LABEL[member.role as Role] ?? member.role}
                </Chip>
                {member.departmentName ? (
                  <Chip className="border-white/25 bg-white/15 text-white">
                    {member.departmentName}
                  </Chip>
                ) : isDelegateTrack(member.membership) ? (
                  <Chip className="border-white/25 bg-white/15 text-white">
                    {DELEGATE.singular}
                  </Chip>
                ) : null}
                <Chip
                  className="border-white/25 bg-white/15" style={{ color: level.level.color }}
                >
                  {level.level.name}
                </Chip>
                <Chip className="border-white/25 bg-white/15 text-white">Rank #{rank}</Chip>
              </div>

              {member.bio && <p className="mt-4 max-w-lg text-sm text-white/75">{member.bio}</p>}

              <div className="mt-5 flex items-center justify-center gap-4 sm:justify-start">
                <span className="flex items-center gap-1.5 text-sm font-semibold">
                  <Flame weeks={member.streakWeeks} size={20} />
                  {member.streakWeeks}-week streak
                </span>
                <span className="text-sm text-white/60">
                  Best: {member.longestStreak} weeks
                </span>
              </div>

              <div className="mt-5 max-w-md">
                <div className="mb-1.5 flex items-center justify-between text-xs text-white/70">
                  <span>
                    <Counter to={member.xpLifetime} /> lifetime XP
                  </span>
                  {level.next && <span>{level.xpToNext.toLocaleString()} to {level.next.name}</span>}
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-white/20">
                  <div
                    className="h-full rounded-full transition-[width] duration-1000" style={{ width: `${level.progress}%`, background: level.level.color }}
                  />
                </div>
              </div>

              <p className="mt-5 text-xs text-white/50">
                Member since {formatDate(member.joinedAt)}
              </p>
            </div>
          </div>
        </Card>
      </Reveal>

      <Reveal delay={0.05} className="mt-6">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {stats.map(({ label, value, icon: Icon, color }) => (
            <Card key={label} className="p-4">
              <span
                className="flex size-9 items-center justify-center" style={{ background: `color-mix(in srgb, ${color} 14%, transparent)`, color }}
              >
                <Icon className="size-4" />
              </span>
              <p className="mt-3 font-display text-2xl font-extrabold tabular-nums">
                <Counter to={value} />
              </p>
              <p className="text-xs text-[var(--text-muted)]">{label}</p>
            </Card>
          ))}
        </div>
      </Reveal>

      {Boolean(badges.length) && (
        <Reveal delay={0.1} className="mt-10">
          <h2 className="mb-4 font-display text-lg font-bold">Badges earned</h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {badges.map((b) => (
              <BadgeCard key={b.slug} badge={{ ...b, earned: true }} locked={false} />
            ))}
          </div>
        </Reveal>
      )}
    </div>
  );
}
