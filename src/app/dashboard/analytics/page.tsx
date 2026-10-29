import type { Metadata } from "next";
import { CalendarCheck, HeartHandshake, Target, TrendingUp } from "lucide-react";
import {
  ActivityHeatmap,
  AttendanceDonut,
  SportRadarChart,
  XpOverTimeChart,
} from "@/components/admin/charts";
import { Card, Chip, Progress, Stat } from "@/components/ui";
import { Reveal } from "@/components/motion";
import { requireAuth } from "@/lib/auth";
import { getMemberAnalytics, getDashboard } from "@/lib/member-queries";
import { formatDate } from "@/lib/utils";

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
      <div>
        <h1 className="font-display text-2xl font-extrabold sm:text-3xl">My stats</h1>
        <p className="mt-1.5 text-sm text-[var(--text-muted)]">
          How you have actually shown up this season.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          label="Attendance rate"
          value={`${stats.attendanceRate}%`}
          sub={`${stats.attended} of ${stats.registered} registrations`}
          icon={<Target className="size-4" />}
          accent="#4C9F70"
        />
        <Stat
          label="Check-ins"
          value={stats.attended}
          icon={<CalendarCheck className="size-4" />}
          accent="#203FD7"
        />
        <Stat
          label="Volunteer hours"
          value={stats.volunteerHours}
          icon={<HeartHandshake className="size-4" />}
          accent="#7C5CD6"
        />
        <Stat
          label="Lifetime XP"
          value={data.member.xpLifetime.toLocaleString()}
          sub={data.level.level.name}
          icon={<TrendingUp className="size-4" />}
          accent="#FED501"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Reveal>
          <Card className="h-full p-5">
            <h2 className="font-display font-bold">Attendance</h2>
            <p className="mb-2 text-xs text-[var(--text-muted)]">
              Registered versus actually turned up
            </p>
            <AttendanceDonut attended={stats.attended} missed={stats.missed} />
          </Card>
        </Reveal>

        <Reveal delay={0.05} className="lg:col-span-2">
          <Card className="h-full p-5">
            <h2 className="font-display font-bold">XP over time</h2>
            <p className="mb-4 text-xs text-[var(--text-muted)]">
              Weekly XP across the last 26 weeks
            </p>
            <XpOverTimeChart data={stats.xpSeries} />
          </Card>
        </Reveal>
      </div>

      <Reveal delay={0.1}>
        <Card className="p-5">
          <h2 className="font-display font-bold">Activity heatmap</h2>
          <p className="mb-4 text-xs text-[var(--text-muted)]">
            One square per week — darker means more sessions
          </p>
          <ActivityHeatmap weeks={stats.heatmap} />
          <div className="mt-4 flex items-center gap-2 text-[11px] text-[var(--text-muted)]">
            <span>Less</span>
            {["var(--bg-subtle)", "#DDE3FB", "#4C66E3", "#203FD7"].map((c) => (
              <span
                key={c}
                className="size-3.5 rounded-[3px] border border-[var(--border)]"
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
            <h2 className="font-display font-bold">What you do</h2>
            <p className="mb-4 text-xs text-[var(--text-muted)]">Check-ins by activity type</p>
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
            <h2 className="font-display font-bold">You vs your department</h2>
            <p className="mb-5 text-xs text-[var(--text-muted)]">
              Check-ins compared with the average in {data.member.departmentName ?? "the club"}
            </p>

            <div className="space-y-4">
              <div>
                <div className="mb-1.5 flex items-center justify-between text-sm">
                  <span className="font-medium">You</span>
                  <span className="font-display font-bold tabular-nums">
                    {stats.vsDepartment.you}
                  </span>
                </div>
                <Progress value={(stats.vsDepartment.you / best) * 100} height={12} />
              </div>
              <div>
                <div className="mb-1.5 flex items-center justify-between text-sm">
                  <span className="text-[var(--text-muted)]">Department average</span>
                  <span className="font-display font-bold tabular-nums text-[var(--text-muted)]">
                    {stats.vsDepartment.average}
                  </span>
                </div>
                <Progress
                  value={(stats.vsDepartment.average / best) * 100}
                  height={12}
                  barClassName="from-ax-slate-300 to-ax-slate"
                />
              </div>
            </div>

            <p className="mt-5 rounded-xl bg-[var(--bg-subtle)] p-3 text-xs text-[var(--text-muted)]">
              {stats.vsDepartment.you >= stats.vsDepartment.average
                ? "You're showing up more than most of your department. Keep it going."
                : "A couple more sessions puts you above your department average."}
            </p>
          </Card>
        </Reveal>
      </div>

      <Reveal delay={0.25}>
        <Card className="p-5">
          <h2 className="font-display font-bold">XP ledger</h2>
          <p className="mb-4 text-xs text-[var(--text-muted)]">
            Every point you have earned, and what it was for
          </p>
          {stats.ledger.length ? (
            <ul className="max-h-96 divide-y divide-[var(--border)] overflow-y-auto">
              {stats.ledger.map((l, i) => (
                <li key={i} className="flex items-center gap-3 py-2.5">
                  <Chip color={l.amount >= 0 ? "#4C9F70" : "#FF4D6D"} dot>
                    {l.amount >= 0 ? "+" : ""}
                    {l.amount}
                  </Chip>
                  <span className="min-w-0 flex-1 truncate text-sm">{l.reason}</span>
                  <span className="shrink-0 text-[11px] text-[var(--text-muted)]">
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
