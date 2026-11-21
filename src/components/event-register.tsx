"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, LogIn, QrCode, Ticket, XCircle } from "lucide-react";
import { Button, Card, Chip } from "@/components/ui";
import { useToast } from "@/components/ui/overlays";
import { Countdown } from "@/components/motion";
import { registerForEvent, cancelRegistration } from "@/app/actions/events";
import { formatDate, formatTime } from "@/lib/utils";

export function EventRegister({
  eventId,
  startsAt,
  signedIn,
  registration,
  full,
  checkInOpensMinutesBefore = 30,
  tracksAttendance = true,
}: {
  eventId: string;
  startsAt: string;
  signedIn: boolean;
  registration: { status: string } | null;
  full: boolean;
  checkInOpensMinutesBefore?: number;
  tracksAttendance?: boolean;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = React.useTransition();

  const start = new Date(startsAt).getTime();
  const checkInOpensAt = new Date(start - checkInOpensMinutesBefore * 60000);
  const past = start < Date.now();

  const run = (fn: () => Promise<{ ok: boolean; message?: string; error?: string }>) =>
    startTransition(async () => {
      const res = await fn();
      if (res.ok) {
        toast(res.message ?? "Done.", "success");
        router.refresh();
      } else {
        toast(res.error ?? "Something went wrong.", "error");
      }
    });

  if (!signedIn) {
    return (
      <Card className="p-5">
        <h3 className="font-display font-bold">Members only</h3>
        <p className="mt-1.5 text-sm text-[var(--text-muted)]">
          Log in to register, or apply to join ActiveX.
        </p>
        <div className="mt-4 flex gap-2">
          <Link href="/login" className="flex-1">
            <Button className="w-full" icon={<LogIn className="size-4" />}>
              Log in
            </Button>
          </Link>
          <Link href="/join" className="flex-1">
            <Button variant="outline" className="w-full">
              Apply
            </Button>
          </Link>
        </div>
      </Card>
    );
  }

  const status = registration?.status;
  const isOn = status === "registered" || status === "waitlisted";
  const attended = status === "attended";

  return (
    <Card className="p-5">
      {attended ? (
        <>
          <Chip color="#4C9F70" dot>
            Attended
          </Chip>
          <p className="mt-3 text-sm text-[var(--text-muted)]">
            You checked in to this one. XP has been added to your total.
          </p>
        </>
      ) : past ? (
        <>
          <Chip>Event finished</Chip>
          <p className="mt-3 text-sm text-[var(--text-muted)]">
            {status === "registered"
              ? "You registered but didn't check in."
              : "This event has already happened."}
          </p>
        </>
      ) : (
        <>
          <p className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
            Starts in
          </p>
          <Countdown to={startsAt} className="mt-2.5" />

          <div className="mt-5 space-y-3">
            {isOn ? (
              <>
                <div className="flex items-center gap-2 border border-emerald-400/40 bg-emerald-50 p-3 text-sm dark:bg-emerald-950/40">
                  <CheckCircle2 className="size-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
                  <span>
                    {status === "waitlisted"
                      ? "You're on the waitlist. We'll promote you if a spot opens."
                      : "You're registered."}
                  </span>
                </div>
                {tracksAttendance && (
                  <div className="flex items-start gap-2 bg-[var(--bg-subtle)] p-3 text-xs text-[var(--text-muted)]">
                    <QrCode className="mt-0.5 size-4 shrink-0" />
                    <span>
                      Check-in opens {formatDate(checkInOpensAt)} at {formatTime(checkInOpensAt)}.
                      Show your QR from the dashboard, or enter the event code at the door.
                    </span>
                  </div>
                )}
                <Button
                  variant="ghost" className="w-full" loading={pending}
                  icon={<XCircle className="size-4" />}
                  onClick={() => run(() => cancelRegistration(eventId))}
                >
                  Cancel registration
                </Button>
              </>
            ) : (
              <Button
                variant="spark" size="lg" className="w-full" loading={pending}
                icon={<Ticket className="size-4" />}
                onClick={() => run(() => registerForEvent(eventId))}
              >
                {full ? "Join the waitlist" : "Register"}
              </Button>
            )}
          </div>
        </>
      )}
    </Card>
  );
}
