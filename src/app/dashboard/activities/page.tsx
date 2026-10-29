import type { Metadata } from "next";
import Link from "next/link";
import { CalendarCheck2 } from "lucide-react";
import { Button, Card, Chip, EmptyState, Stat, TableWrap, Td, Th } from "@/components/ui";
import { Reveal } from "@/components/motion";
import { requireAuth } from "@/lib/auth";
import { getDashboard } from "@/lib/member-queries";
import { EVENT_TYPES } from "@/lib/constants";
import { formatDate, formatTime } from "@/lib/utils";

export const metadata: Metadata = { title: "My activities" };
export const dynamic = "force-dynamic";

const STATUS: Record<string, { label: string; color: string }> = {
  registered: { label: "Confirmed", color: "#4C9F70" },
  waitlisted: { label: "Waitlist", color: "#E07B39" },
  attended: { label: "Attended", color: "#203FD7" },
  no_show: { label: "Missed", color: "#FF4D6D" },
};

export default async function ActivitiesPage() {
  const session = await requireAuth();
  const data = await getDashboard(session.sub);

  const now = Date.now();
  const upcoming = data.myActivities.filter((e) => new Date(e.startsAt).getTime() >= now);
  const past = data.myActivities.filter((e) => new Date(e.startsAt).getTime() < now);
  const attended = past.filter((e) => e.registrationStatus === "attended").length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold sm:text-3xl">My activities</h1>
        <p className="mt-1.5 text-sm text-[var(--text-muted)]">
          Everything you have registered for, and how it went.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        <Stat label="Upcoming" value={upcoming.length} accent="#203FD7" />
        <Stat label="Attended" value={data.member.attendanceCount} accent="#4C9F70" />
        <Stat
          label="Turnout"
          value={past.length ? `${Math.round((attended / past.length) * 100)}%` : "—"}
          accent="#FED501"
        />
        <Stat label="Volunteer hours" value={data.member.volunteerHours} accent="#7C5CD6" />
      </div>

      {!data.myActivities.length ? (
        <EmptyState
          icon={<CalendarCheck2 className="size-6" />}
          title="Nothing registered yet"
          description="Sign up for a session and it shows up here."
          action={
            <Link href="/events">
              <Button variant="spark">Browse events</Button>
            </Link>
          }
        />
      ) : (
        <Reveal>
          <TableWrap>
            <table className="w-full">
              <thead className="border-b border-[var(--border)] bg-[var(--bg-subtle)]">
                <tr>
                  <Th>Event</Th>
                  <Th className="hidden sm:table-cell">Type</Th>
                  <Th className="hidden md:table-cell">Venue</Th>
                  <Th>When</Th>
                  <Th>Status</Th>
                </tr>
              </thead>
              <tbody>
                {data.myActivities.map((e) => {
                  const meta = EVENT_TYPES.find((t) => t.key === e.type) ?? EVENT_TYPES[0];
                  const status = STATUS[e.registrationStatus] ?? STATUS.registered;
                  return (
                    <tr
                      key={e._id}
                      className="border-b border-[var(--border)] transition-colors last:border-0 hover:bg-[var(--bg-subtle)]"
                    >
                      <Td>
                        <Link
                          href={`/events/${e.slug}`}
                          className="text-sm font-semibold hover:text-ax-blue dark:hover:text-ax-yellow"
                        >
                          {e.title}
                        </Link>
                      </Td>
                      <Td className="hidden sm:table-cell">
                        <Chip color={meta.color} dot>
                          {meta.label}
                        </Chip>
                      </Td>
                      <Td className="hidden md:table-cell text-sm text-[var(--text-muted)]">
                        {e.venue || "—"}
                      </Td>
                      <Td className="text-sm">
                        <span className="block">{formatDate(e.startsAt)}</span>
                        <span className="text-[11px] text-[var(--text-muted)]">
                          {formatTime(e.startsAt)}
                        </span>
                      </Td>
                      <Td>
                        <Chip color={status.color} dot>
                          {status.label}
                        </Chip>
                      </Td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </TableWrap>
        </Reveal>
      )}
    </div>
  );
}
