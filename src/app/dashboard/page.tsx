import type { Metadata } from "next";
import {
  Announcements,
  BadgeShelf,
  HeroStrip,
  MiniLeaderboard,
  MyActivities,
  NextUp,
  OpenTrivia,
  QuickStats,
  Recommended,
  StreakWidget,
} from "@/components/dashboard/widgets";
import { BirthdayOverlay } from "@/components/dashboard/birthday";
import { Reveal } from "@/components/motion";
import { requireAuth } from "@/lib/auth";
import { getDashboard } from "@/lib/member-queries";

export const metadata: Metadata = { title: "Dashboard" };
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await requireAuth();
  const data = await getDashboard(session.sub);

  return (
    <div className="space-y-6">
      {data.member.birthdayToday && (
        <BirthdayOverlay
          userId={data.member._id}
          name={data.member.name}
          turningAge={data.member.turningAge}
        />
      )}

      <Reveal>
        <HeroStrip data={data} />
      </Reveal>

      <Reveal delay={0.05}>
        <QuickStats data={data} />
      </Reveal>

      <div className="grid gap-6 lg:grid-cols-3">
        <Reveal delay={0.1}>
          <NextUp data={data} />
        </Reveal>
        <Reveal delay={0.13}>
          <StreakWidget data={data} />
        </Reveal>
        <Reveal delay={0.16}>
          <MyActivities data={data} />
        </Reveal>
      </div>

      <Reveal delay={0.19}>
        <OpenTrivia data={data} />
      </Reveal>

      <Reveal delay={0.22}>
        <Recommended data={data} />
      </Reveal>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Reveal delay={0.25}>
            <Announcements data={data} />
          </Reveal>
        </div>
        <div className="space-y-6">
          <Reveal delay={0.28}>
            <MiniLeaderboard data={data} />
          </Reveal>
          <Reveal delay={0.31}>
            <BadgeShelf data={data} />
          </Reveal>
        </div>
      </div>
    </div>
  );
}
