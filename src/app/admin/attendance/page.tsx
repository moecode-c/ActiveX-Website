import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDays, QrCode, Users } from "lucide-react";
import { AdminHeader, DemoBanner } from "@/components/admin/shell";
import { Button, Card, Chip, EmptyState, PanelHead, Progress } from "@/components/ui";
import { requirePermission } from "@/lib/auth";
import { getAdminEvents } from "@/lib/admin-queries";
import { hasDB } from "@/lib/db";
import { EVENT_TYPES } from "@/lib/constants";
import { formatDate, formatTime } from "@/lib/utils";

export const metadata: Metadata = { title: "Attendance" };
export const dynamic = "force-dynamic";

export default async function AdminAttendancePage() {
  await requirePermission("attendance.scan");
  // Events with attendance switched off never reach this page — there is
  // nothing to scan them into.
  const events = (await getAdminEvents()).filter((e) => e.tracksAttendance !== false);

  const now = Date.now();
  const live = events.filter((e) => {
    const start = new Date(e.startsAt).getTime();
    return start - 2 * 3600000 < now && now < start + 6 * 3600000;
  });
  const upcoming = events
    .filter((e) => new Date(e.startsAt).getTime() >= now && !live.includes(e))
    .slice(0, 12);
  const recent = events
    .filter((e) => new Date(e.startsAt).getTime() < now && !live.includes(e))
    .slice(0, 12);

  return (
    <>
      <AdminHeader
        index="06"
        kicker="Operations"
        title="Attendance"
        description="Open an event to scan members in at the door, check the live roster, or mark someone manually."
      />
      <DemoBanner hasDb={hasDB()} />

      {Boolean(live.length) && (
        <section className="mb-8">
          <h2 className="mb-3 flex items-center gap-2 font-display">
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
            </span>
            Happening now
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {live.map((e) => (
              <EventTile key={e._id} event={e} highlight />
            ))}
          </div>
        </section>
      )}

      <section className="mb-8">
        <PanelHead title="Upcoming" className="mb-2.5" />
        {upcoming.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {upcoming.map((e) => (
              <EventTile key={e._id} event={e} />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<CalendarDays className="size-6" />}
            title="Nothing scheduled"
            description="Create an event to start taking attendance."
          />
        )}
      </section>

      {Boolean(recent.length) && (
        <section>
          <PanelHead title="Recent" className="mb-2.5" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {recent.map((e) => (
              <EventTile key={e._id} event={e} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}

function EventTile({
  event,
  highlight,
}: {
  event: {
    _id: string;
    title: string;
    type: string;
    startsAt: string;
    venue?: string;
    capacity?: number;
    registeredCount?: number;
  };
  highlight?: boolean;
}) {
  const meta = EVENT_TYPES.find((t) => t.key === event.type) ?? EVENT_TYPES[0];
  return (
    <Card
      interactive
      className={highlight ? "border-emerald-400/50 shadow-[0_0_0_1px_rgba(76,159,112,0.3)]" : ""}
    >
      <div className="p-4">
        <div className="flex items-start justify-between gap-2">
          <Chip color={meta.color} dot>
            {meta.label}
          </Chip>
          <span className="text-[11px] text-[var(--text-muted)]">
            {formatDate(event.startsAt)} · {formatTime(event.startsAt)}
          </span>
        </div>

        <h3 className="mt-3 font-display leading-snug">{event.title}</h3>
        <p className="mt-1 text-xs text-[var(--text-muted)]">{event.venue || "Venue TBA"}</p>

        <div className="mt-4">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="flex items-center gap-1.5 text-[var(--text-muted)]">
              <Users className="size-3.5" />
              {event.registeredCount ?? 0} registered
            </span>
            {Boolean(event.capacity) && (
              <span className="tabular-nums text-[var(--text-muted)]">
                cap {event.capacity}
              </span>
            )}
          </div>
          {Boolean(event.capacity) && (
            <Progress
              label="Spots taken"
              value={((event.registeredCount ?? 0) / (event.capacity || 1)) * 100}
              height={4}
            />
          )}
        </div>

        <Link href={`/admin/attendance/${event._id}`} className="mt-4 block">
          <Button
            variant={highlight ? "spark" : "outline"}
            className="w-full"
            icon={<QrCode className="size-4" />}
          >
            Open check-in
          </Button>
        </Link>
      </div>
    </Card>
  );
}
