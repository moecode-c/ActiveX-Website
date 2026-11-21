import type { Metadata } from "next";
import { CalendarCheck, HeartHandshake, Target, TrendingUp } from "lucide-react";
import {
  ActivityHeatmap,
  AttendanceDonut,
  SportRadarChart,
  XpOverTimeChart,
} from "@/components/admin/charts";
import { Card, PanelHead, Progress, Stat } from "@/components/ui";
import { PageHeader } from "@/components/page-header";
import { Reveal } from "@/components/motion";
import { requireAuth } from "@/lib/auth";
import { getMemberAnalytics, getDashboard } from "@/lib/member-queries";
import { formatDate, readableColor } from "@/lib/utils";

export const metadata: Metadata = { title: "My stats" };
export const dynamic = "force-dynamic";

export default async function MemberAnalyticsPage() {
  const session = await requireAuth();
  const [stats, data] = await Promise.all([
    getMemberAnalytics(session.sub),
    getDashboard(session.sub),
  ]);

  const best = Math.max(stats.vsDepartment.you, stats.vsDepartment.average, 1);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Dashboard"
        title="My stats"
        description="How you have actually shown up this season."
        className="py-0 pb-7 sm:py-0 sm:pb-8"
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          label="Attendance rate" value={`${stats.attendanceRate}%`}
          sub={`${stats.attended} of ${stats.registered} registrations`}
          icon={<Target className="size-4" />}
          accent="#4C9F70"
        />
        <Stat
          label="Check-ins" value={stats.attended}
          icon={<CalendarCheck className="size-4" />}
          accent="#203FD7"
        />
        <Stat
          label="Volunteer hours" value={stats.volunteerHours}
          icon={<HeartHandshake className="size-4" />}
          accent="#7C5CD6"
        />
        <Stat
          label="Lifetime XP" value={data.member.xpLifetime.toLocaleString()}
          sub={data.level.level.name}
          icon={<TrendingUp className="size-4" />}
          accent="#FED501"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Reveal>
          <Card className="h-full p-5">
            <PanelHead title="Attendance" sub="Registered versus actually turned up" />
            <AttendanceDonut attended={stats.attended} missed={stats.missed} />
          </Card>
        </Reveal>

        <Reveal delay={0.05} className="lg:col-span-2">
          <Card className="h-full p-5">
            <PanelHead title="XP over time" sub="Weekly XP across the last 26 weeks" />
            <XpOverTimeChart data={stats.xpSeries} />
          </Card>
        </Reveal>
      </div>

      <Reveal delay={0.1}>
        <Card className="p-5">
          <PanelHead
            title="Activity heatmap"
            sub="One square per week — darker means more sessions"
          />
          <ActivityHeatmap weeks={stats.heatmap} />
          <div className="ax-label mt-5 flex items-center gap-2 text-[9px] text-[var(--text-muted)]">
            <span>Less</span>
            {["var(--bg-subtle)", "#DCE2FB", "#4C66E3", "#203FD7"].map((c) => (
              <span
                key={c}
                className="size-4 border-2 border-[var(--border)]"
                style={{ background: c }}
              />
            ))}
            <span>More</span>
          </div>
        </Card>
      </Reveal>

      <div className="grid gap-6 lg:grid-cols-2">
        <Reveal delay={0.15}>
          <Card className="h-full p-5">
            <PanelHead title="What you do" sub="Check-ins by activity type" />
            {stats.sportBreakdown.length >= 3 ? (
              <SportRadarChart data={stats.sportBreakdown} />
            ) : (
              <p className="py-10 text-center text-sm text-[var(--text-muted)]">
                Attend a few more sessions and the breakdown appears here.
              </p>
            )}
          </Card>
        </Reveal>

        <Reveal delay={0.2}>
          <Card className="h-full p-5">
            <PanelHead
              title="You vs your department"
              sub={`Check-ins against the average in ${data.member.departmentName ?? "the club"}`}
            />

            <div className="space-y-5">
              <div>
                <div className="mb-2 flex items-end justify-between">
                  <span className="ax-label text-[10px]">You</span>
                  <span className="ax-figure text-2xl">{stats.vsDepartment.you}</span>
                </div>
                <Progress
                  label="Your XP"
                  value={(stats.vsDepartment.you / best) * 100}
                  height={14}
                  segments={14}
                />
              </div>
              <div>
                <div className="mb-2 flex items-end justify-between">
                  <span className="ax-label text-[10px] text-[var(--text-muted)]">
                    Department average
                  </span>
                  <span className="ax-figure text-2xl text-[var(--text-muted)]">
                    {stats.vsDepartment.average}
                  </span>
                </div>
                <Progress
                  label="Department average XP"
                  value={(stats.vsDepartment.average / best) * 100}
                  height={14}
                  barClassName="bg-ax-slate"
                />
              </div>
            </div>

            <p className="mt-6 border-2 border-dashed border-[var(--border-soft)] p-3 text-xs text-[var(--text-muted)]">
              {stats.vsDepartment.you >= stats.vsDepartment.average
                ? "You're showing up more than most of your department. Keep it going."
                : "A couple more sessions puts you above your department average."}
            </p>
          </Card>
        </Reveal>
      </div>

      <Reveal delay={0.25}>
        <Card className="p-5">
          <PanelHead title="XP ledger" sub="Every point you have earned, and what it was for" />
          {stats.ledger.length ? (
            <ul
              tabIndex={0}
              aria-label="XP history"
              className="no-scrollbar max-h-96 overflow-y-auto border-t-2 border-[var(--border)]"
            >
              {stats.ledger.map((l, i) => (
                <li
                  key={i}
                  className="flex items-center gap-3 border-b-2 border-[var(--border)] py-2.5"
                >
                  <span
                    className="ax-figure w-14 shrink-0 text-xl"
                    style={{ color: readableColor(l.amount >= 0 ? "#3F9268" : "#FF4D6D") }}
                  >
                    {l.amount >= 0 ? "+" : ""}
                    {l.amount}
                  </span>
                  <span className="min-w-0 flex-1 truncate font-condensed text-base font-semibold">
                    {l.reason}
                  </span>
                  <span className="ax-label shrink-0 text-[9px] text-[var(--text-muted)]">
                    {formatDate(l.createdAt)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="py-8 text-center text-sm text-[var(--text-muted)]">
              Nothing yet — your first check-in starts the ledger.
            </p>
          )}
        </Card>
      </Reveal>
    </div>
  );
}
