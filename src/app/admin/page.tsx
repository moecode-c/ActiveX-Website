import type { Metadata } from "next";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  FileText,
} from "lucide-react";
import { AdminHeader, DemoBanner } from "@/components/admin/shell";
import { AttendanceTrendChart } from "@/components/admin/charts";
import { Button, Card, Chip, PanelHead } from "@/components/ui";
import { Reveal } from "@/components/motion";
import { Score } from "@/components/kinetic";
import { getAdminOverview, getAnnouncements, getUpcomingEvents } from "@/lib/queries";
import { requireBoard } from "@/lib/auth";
import { hasDB } from "@/lib/db";
import { formatDate, formatTime, relativeTime, readableColor } from "@/lib/utils";
import { ROLE_LABEL } from "@/lib/constants";

export const metadata: Metadata = { title: "Board overview" };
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

  /* The club's standing, read as a scoreboard rather than a tile grid. */
  const scoreboard: {
    label: string;
    value: number;
    suffix?: string;
    sub?: string;
    color: string;
  }[] = [
    { label: "Active members", value: overview.members, color: "#203FD7" },
    {
      label: "Pending applications",
      value: overview.pendingApplications,
      sub: overview.pendingApplications ? "Waiting on a decision" : "All clear",
      color: "#FED501",
    },
    { label: "Upcoming events", value: overview.upcomingEvents, color: "#2F8FD8" },
    {
      label: "Attendance rate",
      value: overview.attendanceRate,
      suffix: "%",
      sub: "Last 8 weeks",
      color: "#3F9268",
    },
    { label: "Active streaks", value: overview.activeStreaks, color: "#FF4D2D" },
  ];

  return (
    <>
      <AdminHeader
        index="01"
        kicker="Board overview"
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

      {/* ── Scoreboard ─────────────────────────────────────── */}
      <div className="grid grid-cols-2 gap-0.5 border-2 border-[var(--border)] bg-[var(--border)] xl:grid-cols-5">
        {scoreboard.map((s, i) => (
          <div
            key={s.label}
            className={`group relative overflow-hidden bg-[var(--bg-elevated)] px-5 py-7 ${
              i === scoreboard.length - 1 ? "col-span-2 xl:col-span-1" : ""
            }`}
          >
            <span
              aria-hidden
              className="ax-stripes absolute inset-x-0 bottom-0 h-0 opacity-70 transition-[height] duration-300 group-hover:h-full"
              style={{ color: readableColor(s.color) }}
            />
            <p className="ax-figure relative text-4xl sm:text-5xl">
              <Score to={s.value} suffix={s.suffix ?? ""} />
            </p>
            <p className="ax-label relative mt-3 text-[10px] text-[var(--text-muted)]">
              {s.label}
            </p>
            {s.sub && (
              <p className="ax-label relative mt-1.5 text-[9px] text-[var(--text-muted)]">
                {s.sub}
              </p>
            )}
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        {/* Attendance trend */}
        <Reveal>
          <Card className="h-full p-5">
            <PanelHead
              title="Attendance trend"
              sub="Share of registrations that actually checked in"
              action={
                <Link href="/admin/analytics">
                  <Button variant="ghost" size="sm" icon={<ArrowRight className="size-3.5" />}>
                    Analytics
                  </Button>
                </Link>
              }
            />
            <AttendanceTrendChart data={overview.attendanceTrend} />
          </Card>
        </Reveal>

        {/* Action queue */}
        <Reveal delay={0.05}>
          <Card className="h-full p-5">
            <PanelHead title="Needs your attention" />
            <ul className="border-t-2 border-[var(--border)]">
              {overview.pendingApplications > 0 && (
                <QueueItem
                  index="01"
                  href="/admin/applications"
                  title={`${overview.pendingApplications} applications pending`}
                  detail="Review, interview and decide."
                />
              )}
              {quiet.map((d, i) => (
                <QueueItem
                  key={d._id}
                  index={String(i + (overview.pendingApplications > 0 ? 2 : 1)).padStart(2, "0")}
                  href="/admin/announcements"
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
                  index={String(
                    quiet.length + (overview.pendingApplications > 0 ? 2 : 1),
                  ).padStart(2, "0")}
                  href="/admin/events"
                  title="Nothing on the calendar"
                  detail="Members have nothing to register for."
                />
              )}
              {!overview.pendingApplications && !quiet.length && Boolean(overview.upcomingEvents) && (
                <li className="flex items-start gap-3 border-b-2 border-[var(--border)] py-4">
                  <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-emerald-700 dark:text-emerald-400" />
                  <span className="font-condensed text-base font-semibold">
                    Everything is handled. Nice.
                  </span>
                </li>
              )}
            </ul>
          </Card>
        </Reveal>
      </div>

      {/* ── Department health, as an editorial list ────────── */}
      <Reveal delay={0.1} className="mt-8">
        <PanelHead
          title="Department health"
          action={
            <span className="ax-label shrink-0 text-[10px] text-[var(--text-muted)]">
              {overview.departments.length} departments
            </span>
          }
        />

        <div className="border-t-2 border-[var(--border)]">
          {overview.departments.map((d, i) => {
            const stale =
              !d.lastAnnouncementAt ||
              Date.now() - new Date(d.lastAnnouncementAt).getTime() > 14 * 86400000;
            return (
              <Link key={d._id} href="/admin/announcements" className="group block">
                <div className="relative flex items-center gap-5 overflow-hidden border-b-2 border-[var(--border)] px-2 py-5 sm:gap-6 sm:px-4">
                  <span
                    aria-hidden
                    className="absolute inset-y-0 left-0 w-0 transition-[width] duration-300 ease-out group-hover:w-full"
                    style={{ background: d.color, opacity: 0.12 }}
                  />
                  <span
                    className="ax-figure relative w-12 shrink-0 text-3xl sm:text-4xl"
                    style={{ color: readableColor(d.color) }}
                  >
                    {String(i + 1).padStart(2, "0")}
                  </span>

                  <div className="relative min-w-0 flex-1">
                    <h3 className="font-display text-2xl leading-none">{d.name}</h3>
                    <p className="ax-label mt-2 text-[9px] text-[var(--text-muted)]">
                      {d.lastAnnouncementAt
                        ? `Last announcement ${relativeTime(d.lastAnnouncementAt)}`
                        : "No announcements yet"}
                    </p>
                  </div>

                  {stale && (
                    <Chip color="#E07B39" dot className="relative shrink-0">
                      Quiet
                    </Chip>
                  )}

                  <span className="relative hidden shrink-0 text-right sm:block">
                    <span className="ax-figure block text-2xl">{d.memberCount}</span>
                    <span className="ax-label block text-[9px] text-[var(--text-muted)]">
                      members
                    </span>
                  </span>
                  <span className="relative hidden shrink-0 text-right sm:block">
                    <span className="ax-figure block text-2xl">
                      {d.attendanceRate ?? "—"}
                      {d.attendanceRate != null && "%"}
                    </span>
                    <span className="ax-label block text-[9px] text-[var(--text-muted)]">
                      attendance
                    </span>
                  </span>

                  <ArrowUpRight className="relative size-5 shrink-0 transition-transform duration-200 group-hover:-translate-y-1 group-hover:translate-x-1" />
                </div>
              </Link>
            );
          })}
        </div>
      </Reveal>

      {/* ── Next up + announcements ────────────────────────── */}
      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <Reveal delay={0.15}>
          <Card className="h-full p-5">
            <PanelHead
              title="Next events"
              action={
                <Link href="/admin/events">
                  <Button variant="ghost" size="sm">
                    Manage
                  </Button>
                </Link>
              }
            />
            {events.length ? (
              <ul className="border-t-2 border-[var(--border)]">
                {events.map((e) => {
                  const date = new Date(e.startsAt);
                  return (
                    <li
                      key={e._id}
                      className="flex items-center gap-4 border-b-2 border-[var(--border)] py-3"
                    >
                      <span className="flex w-10 shrink-0 flex-col items-center">
                        <span className="ax-figure text-2xl leading-none">{date.getDate()}</span>
                        <span className="ax-label mt-1 text-[9px] text-[var(--text-muted)]">
                          {date.toLocaleDateString("en-GB", { month: "short" })}
                        </span>
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-condensed text-base font-semibold leading-tight">
                          {e.title}
                        </span>
                        <span className="ax-label mt-1 block text-[9px] text-[var(--text-muted)]">
                          {formatTime(e.startsAt)} · {e.venue || "Venue TBA"}
                        </span>
                      </span>
                      <span className="ax-figure shrink-0 text-lg text-[var(--text-muted)]">
                        {e.registeredCount ?? 0}
                        {e.capacity ? `/${e.capacity}` : ""}
                      </span>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="py-6 text-center text-sm text-[var(--text-muted)]">
                Nothing scheduled yet.
              </p>
            )}
          </Card>
        </Reveal>

        <Reveal delay={0.2}>
          <Card className="h-full p-5">
            <PanelHead
              title="Latest announcements"
              action={
                <Link href="/admin/announcements">
                  <Button variant="ghost" size="sm">
                    Post
                  </Button>
                </Link>
              }
            />
            {announcements.length ? (
              <ul className="border-t-2 border-[var(--border)]">
                {announcements.map((a, i) => (
                  <li
                    key={a._id}
                    className="flex gap-4 border-b-2 border-[var(--border)] py-3.5"
                  >
                    <span className="ax-figure w-7 shrink-0 text-xl text-[var(--text-muted)]">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-start justify-between gap-2">
                        <span className="font-condensed text-base font-semibold leading-tight">
                          {a.title}
                        </span>
                        {a.pinned && <Chip color="#D4B000">Pinned</Chip>}
                      </span>
                      <span className="mt-1 line-clamp-2 block text-xs text-[var(--text-muted)]">
                        {a.body}
                      </span>
                      <span className="ax-label mt-1.5 block text-[9px] text-[var(--text-muted)]">
                        {formatDate(a.publishAt)}
                        {a.departmentName ? ` · ${a.departmentName}` : " · Club-wide"}
                      </span>
                    </span>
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

/** A numbered row in the action queue — same editorial shape as the lists. */
function QueueItem({
  index,
  href,
  title,
  detail,
}: {
  index: string;
  href: string;
  title: string;
  detail: string;
}) {
  return (
    <li className="border-b-2 border-[var(--border)]">
      <Link href={href} className="group relative flex items-center gap-4 overflow-hidden py-4">
        <span
          aria-hidden
          className="absolute inset-y-0 left-0 w-0 bg-ax-yellow/15 transition-[width] duration-300 ease-out group-hover:w-full"
        />
        <span className="ax-figure relative w-7 shrink-0 text-xl text-[var(--text-muted)]">
          {index}
        </span>
        <span className="relative min-w-0 flex-1">
          <span className="block font-condensed text-base font-semibold leading-tight">
            {title}
          </span>
          <span className="ax-label mt-1 block text-[9px] text-[var(--text-muted)]">{detail}</span>
        </span>
        <AlertCircle className="relative size-4 shrink-0 text-amber-500" />
        <ArrowRight className="relative size-4 shrink-0 text-[var(--text-muted)] transition-transform duration-200 group-hover:translate-x-1" />
      </Link>
    </li>
  );
}
