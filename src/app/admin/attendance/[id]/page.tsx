import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays, MapPin, Zap } from "lucide-react";
import { AdminHeader, DemoBanner } from "@/components/admin/shell";
import { QrScanner } from "@/components/admin/qr-scanner";
import { Roster } from "@/components/admin/roster";
import { Card, Chip, PanelHead } from "@/components/ui";
import { requirePermission } from "@/lib/auth";
import { getEventRoster } from "@/lib/admin-queries";
import { hasDB } from "@/lib/db";
import { EVENT_TYPES } from "@/lib/constants";
import { formatDate, formatTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AttendanceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requirePermission("attendance.scan");
  const { id } = await params;
  const data = (await getEventRoster(id)) as {
    event: {
      _id: string;
      title: string;
      type: string;
      startsAt: string;
      venue?: string;
      xpValue?: number;
      checkInCode?: string;
      tracksAttendance?: boolean;
    } | null;
    registrations: never[];
    attendance: never[];
  };

  if (!data?.event) notFound();
  const { event, registrations, attendance } = data;
  const meta = EVENT_TYPES.find((t) => t.key === event.type) ?? EVENT_TYPES[0];

  if (event.tracksAttendance === false) {
    return (
      <>
        <Link
          href="/admin/attendance"
          className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-muted)] transition-colors hover:text-ax-blue dark:hover:text-ax-blue-300"
        >
          <ArrowLeft className="size-4" /> All events
        </Link>

        <AdminHeader
          kicker="Attendance"
          title={event.title}
          description="Attendance is switched off for this event."
        />

        <Card className="p-6">
          <p className="text-sm text-[var(--text-muted)]">
            There is no scanner and no event code here, and nobody can be checked in —
            by scan or by hand. Switch attendance back on from{" "}
            <Link href="/admin/events" className="font-medium text-ax-blue dark:text-ax-blue-300 hover:underline">
              Events
            </Link>{" "}
            if that was a mistake.
          </p>
        </Card>
      </>
    );
  }

  return (
    <>
      <Link
        href="/admin/attendance"
        className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-muted)] transition-colors hover:text-ax-blue dark:hover:text-ax-blue-300"
      >
        <ArrowLeft className="size-4" /> All events
      </Link>

      <AdminHeader
        kicker="Attendance · check-in"
        title={event.title}
        description="Scan members in, or mark them manually."
      />
      <DemoBanner hasDb={hasDB()} />

      <Card className="mb-6 grid grid-cols-2 divide-x divide-y-2 divide-[var(--border)] overflow-hidden sm:grid-cols-4 sm:divide-y-0">
        {[
          { icon: CalendarDays, label: "Date", value: formatDate(event.startsAt) },
          { icon: CalendarDays, label: "Time", value: formatTime(event.startsAt) },
          { icon: MapPin, label: "Venue", value: event.venue || "TBA" },
          { icon: Zap, label: "XP per check-in", value: String(event.xpValue ?? 0) },
        ].map(({ icon: Icon, label, value }) => (
          <div key={label} className="p-4">
            <Icon className="size-4 text-[var(--text-muted)]" />
            <p className="mt-2.5 text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
              {label}
            </p>
            <p className="mt-0.5 truncate text-sm font-semibold">{value}</p>
          </div>
        ))}
      </Card>

      <div className="mb-4">
        <Chip color={meta.color} dot>
          {meta.label}
        </Chip>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div>
          <PanelHead title="Scanner" className="mb-2.5" />
          <QrScanner eventId={id} />
        </div>
        <div>
          <PanelHead title="Roster" className="mb-2.5" />
          <Roster
            eventId={id}
            eventTitle={event.title}
            checkInCode={event.checkInCode ?? ""}
            registrations={registrations}
            attendance={attendance}
          />
        </div>
      </div>
    </>
  );
}
