import type { Metadata } from "next";
import { CheckCircle2, Flame, UserCheck, Users } from "lucide-react";
import { AdminHeader, DemoBanner } from "@/components/admin/shell";
import {
  AttendanceTrendChart,
  DepartmentBarChart,
  XpOverTimeChart,
} from "@/components/admin/charts";
import { Card, PanelHead, Progress, Stat } from "@/components/ui";
import { Reveal } from "@/components/motion";
import { requirePermission } from "@/lib/auth";
import { getAnalytics } from "@/lib/admin-queries";
import { hasDB } from "@/lib/db";
import { readableColor } from "@/lib/utils";

export const metadata: Metadata = { title: "Analytics" };
export const dynamic = "force-dynamic";

export default async function AdminAnalyticsPage() {
  await requirePermission("analytics.view");
  const data = await getAnalytics();

  const { funnel, retention } = data;
  const totalMembers = retention.active + retention.dormant;

  const funnelSteps = [
    { label: "Applications received", value: funnel.total, color: "#203FD7" },
    { label: "Interviewed", value: funnel.interviewed, color: "#7C5CD6" },
    { label: "Accepted", value: funnel.accepted, color: "#4C9F70" },
  ];

  return (
    <>
      <AdminHeader
        index="12"
        kicker="Club business"
        title="Analytics"
        description="How the club is actually doing: turnout, department balance, recruitment and retention."
      />
      <DemoBanner hasDb={hasDB()} />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          label="Members"
          value={totalMembers}
          icon={<Users className="size-4" />}
          accent="#203FD7"
        />
        <Stat
          label="Holding a streak"
          value={retention.active}
          sub={totalMembers ? `${Math.round((retention.active / totalMembers) * 100)}% of members` : undefined}
          icon={<Flame className="size-4" />}
          accent="#FF4D2D"
        />
        <Stat
          label="Dormant"
          value={retention.dormant}
          sub="No qualifying activity this week"
          icon={<UserCheck className="size-4" />}
          accent="#6B7490"
        />
        <Stat
          label="Acceptance rate"
          value={funnel.total ? `${Math.round((funnel.accepted / funnel.total) * 100)}%` : "—"}
          icon={<CheckCircle2 className="size-4" />}
          accent="#4C9F70"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Reveal>
          <Card className="p-5">
            <PanelHead title="Attendance trend" className="mb-2.5" />
            <p className="mb-4 text-xs text-[var(--text-muted)]">
              Share of registrations that checked in
            </p>
            <AttendanceTrendChart data={data.attendanceTrend} />
          </Card>
        </Reveal>

        <Reveal delay={0.05}>
          <Card className="p-5">
            <PanelHead title="XP awarded over time" className="mb-2.5" />
            <p className="mb-4 text-xs text-[var(--text-muted)]">Weekly totals across the club</p>
            <XpOverTimeChart data={data.xpSeries} />
          </Card>
        </Reveal>

        <Reveal delay={0.1}>
          <Card className="p-5">
            <PanelHead title="Members per department" className="mb-2.5" />
            <p className="mb-4 text-xs text-[var(--text-muted)]">
              A lopsided split is worth fixing at the next intake
            </p>
            <DepartmentBarChart
              data={data.departments.map((d) => ({
                name: d.name,
                value: d.memberCount,
                color: d.color,
              }))}
            />
          </Card>
        </Reveal>

        <Reveal delay={0.15}>
          <Card className="p-5">
            <PanelHead title="Event popularity" className="mb-2.5" />
            <p className="mb-4 text-xs text-[var(--text-muted)]">
              Registrations on the ten most recent events
            </p>
            <DepartmentBarChart data={data.eventPopularity} />
          </Card>
        </Reveal>

        <Reveal delay={0.2} className="lg:col-span-2">
          <Card className="p-5">
            <PanelHead title="Recruitment funnel" className="mb-2.5" />
            <p className="mb-5 text-xs text-[var(--text-muted)]">
              Where applicants drop off between applying and joining
            </p>

            <div className="space-y-4">
              {funnelSteps.map((step) => {
                const pct = funnel.total ? (step.value / funnel.total) * 100 : 0;
                return (
                  <div key={step.label}>
                    <div className="mb-1.5 flex items-center justify-between text-sm">
                      <span className="font-medium">{step.label}</span>
                      <span className="tabular-nums text-[var(--text-muted)]">
                        {step.value} · {Math.round(pct)}%
                      </span>
                    </div>
                    <Progress
                      label={step.label}
                      value={pct}
                      height={10}
                      barClassName="bg-none"
                      className="[&>div]:transition-all"
                    />
                    <div
                      className="-mt-2.5 h-2.5"
                      style={{ width: `${pct}%`, background: step.color }}
                    />
                  </div>
                );
              })}
            </div>

            <div className="mt-6 grid grid-cols-3 gap-3 border-t-2 border-[var(--border)] pt-5 text-center">
              {[
                { label: "Pending", value: funnel.pending, color: "#FED501" },
                { label: "Accepted", value: funnel.accepted, color: "#4C9F70" },
                { label: "Rejected", value: funnel.rejected, color: "#FF4D6D" },
              ].map((s) => (
                <div key={s.label}>
                  <p className="font-display text-2xl" style={{ color: readableColor(s.color) }}>
                    {s.value}
                  </p>
                  <p className="text-xs text-[var(--text-muted)]">{s.label}</p>
                </div>
              ))}
            </div>
          </Card>
        </Reveal>
      </div>
    </>
  );
}
