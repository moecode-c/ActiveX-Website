import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  FileText,
  Flame,
  TrendingUp,
  Users,
} from "lucide-react";
import { AdminHeader, DemoBanner } from "@/components/admin/shell";
import { AttendanceTrendChart } from "@/components/admin/charts";
import { Button, Card, Chip, Stat } from "@/components/ui";
import { Reveal } from "@/components/motion";
import { getAdminOverview, getAnnouncements, getUpcomingEvents } from "@/lib/queries";
import { requireBoard } from "@/lib/auth";
import { hasDB } from "@/lib/db";
import { formatDate, formatTime, relativeTime } from "@/lib/utils";
import { ROLE_LABEL } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function AdminOverviewPage() {
  const [session, overview, events, announcements] = await Promise.all([
    requireBoard(),
    getAdminOverview(),
    getUpcomingEvents(4),
    getAnnouncements(null, 3),
  ]);

  const quiet = overview.departments.filter(
    (d) =>
      !d.lastAnnouncementAt ||
      Date.now() - new Date(d.lastAnnouncementAt).getTime() > 14 * 86400000,
  );

  return (
    <>
      <AdminHeader
        title={`Welcome back, ${session.name.split(" ")[0]}`}
        description={`You're signed in as ${ROLE_LABEL[session.role]}. Here's where the club stands today.`}
        action={
          <>
            <Link href="/admin/events">
              <Button variant="outline" icon={<CalendarDays className="size-4" />}>
                New event
              </Button>
            </Link>
            <Link href="/admin/applications">
              <Button variant="spark" icon={<FileText className="size-4" />}>
                Review applications
              </Button>
            </Link>
          </>
        }
      />

      <DemoBanner hasDb={hasDB()} />

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <Stat
          label="Active members"
          value={overview.members}
          icon={<Users className="size-4" />}
          accent="#203FD7"
        />
        <Stat
          label="Pending applications"
          value={overview.pendingApplications}
          sub={overview.pendingApplications ? "Waiting on a decision" : "All clear"}
          icon={<FileText className="size-4" />}
          accent="#FED501"
        />
        <Stat
          label="Upcoming events"
          value={overview.upcomingEvents}
          icon={<CalendarDays className="size-4" />}
          accent="#2F8FD8"
        />
        <Stat
          label="Attendance rate"
          value={`${overview.attendanceRate}%`}
          sub="Last 8 weeks"
          icon={<TrendingUp className="size-4" />}
          accent="#4C9F70"
        />
        <Stat
          label="Active streaks"
          value={overview.activeStreaks}
          icon={<Flame className="size-4" />}
          accent="#FF4D2D"
        />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        {/* Attendance trend */}
        <Reveal>
          <Card className="p-5">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="font-display font-bold">Attendance trend</h2>
                <p className="text-xs text-[var(--text-muted)]">
                  Share of registrations that actually checked in
                </p>
              </div>
              <Link href="/admin/analytics">
                <Button variant="ghost" size="sm" icon={<ArrowRight className="size-3.5" />}>
                  Analytics
                </Button>
              </Link>
            </div>
            <AttendanceTrendChart data={overview.attendanceTrend} />
          </Card>
        </Reveal>

        {/* Action queue */}
        <Reveal delay={0.05}>
          <Card className="p-5">
            <h2 className="font-display font-bold">Needs your attention</h2>
            <ul className="mt-4 space-y-2.5">
              {overview.pendingApplications > 0 && (
                <QueueItem
                  href="/admin/applications"
                  tone="warn"
                  title={`${overview.pendingApplications} applications pending`}
                  detail="Review, interview and decide."
                />
              )}
              {quiet.map((d) => (
                <QueueItem
                  key={d._id}
                  href="/admin/announcements"
                  tone="warn"
                  title={`${d.name} has gone quiet`}
                  detail={
                    d.lastAnnouncementAt
                      ? `Last announcement ${relativeTime(d.lastAnnouncementAt)}.`
                      : "No announcements yet."
                  }
                />
              ))}
              {!overview.upcomingEvents && (
                <QueueItem
                  href="/admin/events"
                  tone="warn"
                  title="Nothing on the calendar"
                  detail="Members have nothing to register for."
                />
              )}
              {!overview.pendingApplications && !quiet.length && Boolean(overview.upcomingEvents) && (
                <li className="flex items-start gap-2.5 rounded-xl bg-emerald-50 p-3 text-sm dark:bg-emerald-950/30">
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                  <span>Everything is handled. Nice.</span>
                </li>
              )}
            </ul>
          </Card>
        </Reveal>
      </div>

      {/* Department health */}
      <Reveal delay={0.1} className="mt-6">
        <h2 className="mb-3 font-display font-bold">Department health</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {overview.departments.map((d) => {
            const stale =
              !d.lastAnnouncementAt ||
              Date.now() - new Date(d.lastAnnouncementAt).getTime() > 14 * 86400000;
            return (
              <Card key={d._id} className="p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2">
                    <span className="size-2.5 rounded-full" style={{ background: d.color }} />
                    <span className="font-display text-sm font-bold">{d.name}</span>
                  </span>
                  {stale && (
                    <Chip color="#E07B39" dot>
                      Quiet
                    </Chip>
                  )}
                </div>
                <div className="mt-3.5 grid grid-cols-2 gap-3">
                  <div>
                    <p className="font-display text-xl font-extrabold tabular-nums">
                      {d.memberCount}
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)]">members</p>
                  </div>
                  <div>
                    <p className="font-display text-xl font-extrabold tabular-nums">
                      {d.attendanceRate ?? "—"}
                      {d.attendanceRate != null && "%"}
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)]">attendance</p>
                  </div>
                </div>
                <p className="mt-3 border-t border-[var(--border)] pt-2.5 text-[11px] text-[var(--text-muted)]">
                  {d.lastAnnouncementAt
                    ? `Last announcement ${relativeTime(d.lastAnnouncementAt)}`
                    : "No announcements yet"}
                </p>
              </Card>
            );
          })}
        </div>
      </Reveal>

      {/* Next up + announcements */}
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Reveal delay={0.15}>
          <Card className="p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display font-bold">Next events</h2>
              <Link href="/admin/events">
                <Button variant="ghost" size="sm">
                  Manage
                </Button>
              </Link>
            </div>
            {events.length ? (
              <ul className="divide-y divide-[var(--border)]">
                {events.map((e) => (
                  <li key={e._id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                    <span className="flex size-10 shrink-0 flex-col items-center justify-center rounded-xl bg-[var(--bg-subtle)]">
                      <span className="font-display text-sm font-bold leading-none">
                        {new Date(e.startsAt).getDate()}
                      </span>
                      <span className="text-[9px] uppercase text-[var(--text-muted)]">
                        {new Date(e.startsAt).toLocaleDateString("en-GB", { month: "short" })}
                      </span>
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{e.title}</span>
                      <span className="text-[11px] text-[var(--text-muted)]">
                        {formatTime(e.startsAt)} · {e.venue || "Venue TBA"}
                      </span>
                    </span>
                    <span className="text-right text-xs tabular-nums text-[var(--text-muted)]">
                      {e.registeredCount ?? 0}
                      {e.capacity ? `/${e.capacity}` : ""}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="py-6 text-center text-sm text-[var(--text-muted)]">
                Nothing scheduled yet.
              </p>
            )}
          </Card>
        </Reveal>

        <Reveal delay={0.2}>
          <Card className="p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display font-bold">Latest announcements</h2>
              <Link href="/admin/announcements">
                <Button variant="ghost" size="sm">
                  Post
                </Button>
              </Link>
            </div>
            {announcements.length ? (
              <ul className="divide-y divide-[var(--border)]">
                {announcements.map((a) => (
                  <li key={a._id} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold">{a.title}</p>
                      {a.pinned && <Chip color="#FED501">Pinned</Chip>}
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs text-[var(--text-muted)]">{a.body}</p>
                    <p className="mt-1.5 text-[11px] text-[var(--text-muted)]">
                      {formatDate(a.publishAt)}
                      {a.departmentName ? ` · ${a.departmentName}` : " · Club-wide"}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="py-6 text-center text-sm text-[var(--text-muted)]">
                No announcements yet.
              </p>
            )}
          </Card>
        </Reveal>
      </div>
    </>
  );
}

function QueueItem({
  href,
  title,
  detail,
  tone,
}: {
  href: string;
  title: string;
  detail: string;
  tone: "warn" | "info";
}) {
  return (
    <li>
      <Link
        href={href}
        className="flex items-start gap-2.5 rounded-xl bg-[var(--bg-subtle)] p-3 text-sm transition-colors hover:bg-ax-blue-50 dark:hover:bg-ax-ink-700"
      >
        <AlertCircle
          className={`mt-0.5 size-4 shrink-0 ${tone === "warn" ? "text-amber-500" : "text-ax-blue"}`}
        />
        <span className="min-w-0 flex-1">
          <span className="block font-medium">{title}</span>
          <span className="block text-xs text-[var(--text-muted)]">{detail}</span>
        </span>
        <ArrowRight className="mt-0.5 size-4 shrink-0 text-[var(--text-muted)]" />
      </Link>
    </li>
  );
}
