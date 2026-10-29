"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import QRCode from "react-qr-code";
import { Check, Clock, Maximize2, Search, UserCheck, X } from "lucide-react";
import { Avatar, Button, Card, Chip, Field, Input, Tabs, Textarea } from "@/components/ui";
import { Modal, useToast } from "@/components/ui/overlays";
import { manualCheckIn } from "@/app/actions/events";
import { cn, formatTime } from "@/lib/utils";

interface RosterPerson {
  _id: string;
  user: { _id: string; name: string; username?: string; avatar?: string; qrCode?: string };
  status: string;
}

interface AttendanceEntry {
  _id: string;
  user: { _id: string; name: string; avatar?: string };
  checkedInAt: string;
  method: string;
  late?: boolean;
}

export function Roster({
  eventId,
  eventTitle,
  checkInCode,
  registrations,
  attendance,
}: {
  eventId: string;
  eventTitle: string;
  checkInCode: string;
  registrations: RosterPerson[];
  attendance: AttendanceEntry[];
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [tab, setTab] = React.useState("pending");
  const [q, setQ] = React.useState("");
  const [fullscreen, setFullscreen] = React.useState(false);
  const [manualFor, setManualFor] = React.useState<RosterPerson | null>(null);
  const [reason, setReason] = React.useState("");
  const [pending, startTransition] = React.useTransition();

  const checkedIds = new Set(attendance.map((a) => String(a.user._id)));
  const notYet = registrations.filter((r) => !checkedIds.has(String(r.user._id)));

  const match = (name: string) => name.toLowerCase().includes(q.trim().toLowerCase());

  function doManual() {
    if (!manualFor) return;
    startTransition(async () => {
      const res = await manualCheckIn(eventId, manualFor.user._id, reason);
      if (res.ok) {
        toast(`${manualFor.user.name} checked in.`, "success");
        setManualFor(null);
        setReason("");
        router.refresh();
      } else {
        toast(res.error, "error");
      }
    });
  }

  return (
    <>
      {/* Counter */}
      <Card className="mb-5 p-5">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-wider text-[var(--text-muted)]">
              Checked in
            </p>
            <p className="mt-1 font-display text-4xl font-extrabold tabular-nums">
              {attendance.length}
              <span className="text-xl text-[var(--text-muted)]"> / {registrations.length}</span>
            </p>
          </div>
          <div className="text-right">
            <p className="font-display text-2xl font-bold tabular-nums">
              {registrations.length
                ? Math.round((attendance.length / registrations.length) * 100)
                : 0}
              %
            </p>
            <p className="text-xs text-[var(--text-muted)]">turnout</p>
          </div>
        </div>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-[var(--bg-subtle)]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-ax-blue to-ax-yellow transition-[width] duration-700"
            style={{
              width: `${registrations.length ? (attendance.length / registrations.length) * 100 : 0}%`,
            }}
          />
        </div>
      </Card>

      {/* Event QR */}
      <Card className="mb-5 p-5">
        <div className="flex items-center gap-4">
          <div className="rounded-xl bg-white p-2.5">
            <QRCode value={checkInCode || eventId} size={76} />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="font-display text-sm font-bold">Event code</h3>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              Members can scan this instead of being scanned.
            </p>
            <code className="mt-1.5 block font-display text-lg font-bold tracking-wider">
              {checkInCode || "—"}
            </code>
          </div>
          <Button
            variant="outline"
            size="sm"
            icon={<Maximize2 className="size-3.5" />}
            onClick={() => setFullscreen(true)}
          >
            Display
          </Button>
        </div>
      </Card>

      {/* Roster */}
      <Card className="overflow-hidden">
        <div className="space-y-3 border-b border-[var(--border)] p-4">
          <Tabs
            tabs={[
              { key: "pending", label: "Not in yet", count: notYet.length },
              { key: "in", label: "Checked in", count: attendance.length },
            ]}
            active={tab}
            onChange={setTab}
          />
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--text-muted)]" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Find a name…"
              className="pl-9"
            />
          </div>
        </div>

        <ul className="max-h-120 divide-y divide-[var(--border)] overflow-y-auto">
          {tab === "pending" &&
            notYet
              .filter((r) => match(r.user.name))
              .map((r) => (
                <li key={r._id} className="flex items-center gap-3 p-3.5">
                  <Avatar name={r.user.name} src={r.user.avatar} size={34} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{r.user.name}</span>
                    <span className="text-[11px] text-[var(--text-muted)]">
                      {r.status === "waitlisted" ? "Waitlisted" : "Registered"}
                    </span>
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    icon={<UserCheck className="size-3.5" />}
                    onClick={() => setManualFor(r)}
                  >
                    Check in
                  </Button>
                </li>
              ))}

          {tab === "in" &&
            attendance
              .filter((a) => match(a.user.name))
              .map((a) => (
                <li key={a._id} className="flex items-center gap-3 p-3.5">
                  <Avatar name={a.user.name} src={a.user.avatar} size={34} ring="#4C9F70" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{a.user.name}</span>
                    <span className="text-[11px] text-[var(--text-muted)]">
                      {formatTime(a.checkedInAt)} ·{" "}
                      {a.method === "manual"
                        ? "manual"
                        : a.method === "qr_event"
                          ? "scanned event code"
                          : "scanned at door"}
                    </span>
                  </span>
                  {a.late && (
                    <Chip color="#E07B39" dot>
                      <Clock className="size-3" />
                      Late
                    </Chip>
                  )}
                  <Check className="size-4 text-emerald-600" />
                </li>
              ))}

          {((tab === "pending" && !notYet.length) || (tab === "in" && !attendance.length)) && (
            <li className="p-8 text-center text-sm text-[var(--text-muted)]">
              {tab === "pending" ? "Everyone registered is in." : "Nobody has checked in yet."}
            </li>
          )}
        </ul>
      </Card>

      {/* Fullscreen QR for the door */}
      <Modal open={fullscreen} onClose={() => setFullscreen(false)} size="lg">
        <div className="flex flex-col items-center gap-6 py-6 text-center">
          <div>
            <p className="text-sm uppercase tracking-wider text-[var(--text-muted)]">
              Scan to check in
            </p>
            <h2 className="mt-2 font-display text-2xl font-extrabold">{eventTitle}</h2>
          </div>
          <div className="rounded-3xl bg-white p-6">
            <QRCode value={checkInCode || eventId} size={300} />
          </div>
          <code className="font-display text-3xl font-extrabold tracking-[0.2em]">
            {checkInCode || "—"}
          </code>
        </div>
      </Modal>

      {/* Manual check-in */}
      <Modal
        open={Boolean(manualFor)}
        onClose={() => setManualFor(null)}
        title={`Check in ${manualFor?.user.name}?`}
        description="Manual check-ins are logged with your name and the reason."
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setManualFor(null)}>
              Cancel
            </Button>
            <Button variant="spark" loading={pending} onClick={doManual}>
              Check in
            </Button>
          </>
        }
      >
        <Field label="Reason" hint="e.g. phone died, forgot their code.">
          <Textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Why the manual override?"
          />
        </Field>
      </Modal>
    </>
  );
}
