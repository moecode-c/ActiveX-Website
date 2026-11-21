"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import QRCode from "react-qr-code";
import {
  ArrowRight,
  ArrowUpRight,
  Brain,
  CalendarDays,
  Lock,
  MapPin,
  Megaphone,
  Pin,
  QrCode,
  Sparkles,
  Trophy,
} from "lucide-react";
import { Avatar, Button, Card, Chip, EmptyState, PanelHead } from "@/components/ui";
import { Modal, useToast } from "@/components/ui/overlays";
import { HazardRule, Spotlight } from "@/components/kinetic";
import { Countdown, Counter } from "@/components/motion";
import { Flame, LevelRing, Stamp } from "@/components/brand";
import { markAnnouncementRead } from "@/app/actions/content";
import { checkInWithEventCode } from "@/app/actions/events";
import {
  DELEGATE,
  EVENT_TYPES,
  RARITY_COLOR,
  isDelegateTrack,
  type Rarity,
} from "@/lib/constants";
import { cn, compactNumber, formatDate, formatTime, relativeTime, deepColor } from "@/lib/utils";
import type { DashboardVM } from "@/lib/member-queries";
import { LucideIcon } from "@/components/lucide-icon";

/* ──────────────────────────────────────────────────────────────
   Widget furniture. Every panel gets the same anchor the public
   sections use: a title in Anton against a rule, with the link
   or chip riding on the end of it.
   ────────────────────────────────────────────────────────────── */

function WidgetLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="ax-label shrink-0 text-[10px] text-[var(--text)] underline decoration-ax-yellow decoration-2 underline-offset-[3px] transition-[text-decoration-thickness] hover:decoration-[3px]"
    >
      {children}
    </Link>
  );
}

/** A horizontal segmented meter that reads on a dark slab. */
function SlabMeter({
  progress,
  color,
  segments = 24,
  label,
}: {
  progress: number;
  color: string;
  segments?: number;
  label: string;
}) {
  const pct = Math.max(0, Math.min(100, progress));
  const filled = Math.round((pct / 100) * segments);
  return (
    <div
      className="flex gap-1"
      role="progressbar"
      aria-label={label}
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      {Array.from({ length: segments }, (_, i) => (
        <span
          key={i}
          className={cn(
            "h-2.5 flex-1 border transition-colors duration-500",
            i < filled ? "border-transparent" : "border-white/30 bg-transparent",
          )}
          style={i < filled ? { background: color } : undefined}
        />
      ))}
    </div>
  );
}

/* ── Hero strip ────────────────────────────────────────────── */

/**
 * The member's own poster: a dark ink slab carrying the grain and the speed
 * stripes, the season figure given scoreboard weight, closed with a hazard
 * rule — the same treatment the league section gets on the home page.
 */
export function HeroStrip({ data }: { data: DashboardVM }) {
  const { member, level } = data;
  const [qrOpen, setQrOpen] = React.useState(false);

  return (
    <>
      <div className="relative overflow-hidden border-2 border-[var(--border)] bg-ax-ink text-white shadow-[3px_3px_0_0_var(--edge)]">
        <Spotlight className="ax-grain">
          <div aria-hidden className="ax-stripes-diagonal absolute inset-0 text-white/[0.05]" />

          <div className="relative flex flex-col gap-7 p-5 sm:p-7 lg:flex-row lg:items-center lg:gap-8">
            <LevelRing
              progress={level.progress}
              size={112}
              stroke={9}
              color={level.level.color}
              className="shrink-0"
            >
              <Avatar name={member.name} src={member.avatar} size={78} />
            </LevelRing>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-3">
                <span className="ax-label text-[10px] text-ax-yellow">
                  {member.departmentName ??
                    (isDelegateTrack(member.membership) ? DELEGATE.singular : "Club-wide")}
                </span>
                <span aria-hidden className="h-0.5 flex-1 bg-white/20" />
              </div>

              <h1 className="mt-3 font-display text-4xl leading-[0.9] sm:text-5xl">
                {member.name}
              </h1>

              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                <Chip
                  className="bg-white/10"
                  style={{ color: level.level.color, borderColor: level.level.color }}
                >
                  {level.level.name}
                </Chip>
                <Chip className="border-white/30 bg-white/10 text-white">
                  Rank {String(member.rank).padStart(2, "0")}
                </Chip>
                <span className="ax-label flex items-center gap-1.5 text-[10px] text-white/80">
                  <Flame weeks={member.streakWeeks} size={18} />
                  {member.streakWeeks}-week streak
                </span>
              </div>

              <div className="mt-6 max-w-md">
                <div className="mb-2 flex items-center justify-between gap-4">
                  <span className="ax-label text-[10px] text-white/60">
                    <Counter to={member.xpLifetime} /> XP lifetime
                  </span>
                  {level.next && (
                    <span className="ax-label text-[10px] text-white/60">
                      {level.xpToNext.toLocaleString()} to {level.next.name}
                    </span>
                  )}
                </div>
                <SlabMeter
                  progress={level.progress}
                  color={level.level.color}
                  label={`Progress to ${level.next?.name ?? "the top tier"}`}
                />
              </div>
            </div>

            {/* Scoreboard column */}
            <div className="flex shrink-0 items-stretch gap-3">
              <div className="border-2 border-white/25 px-5 py-4 text-center">
                <p className="ax-figure text-5xl text-ax-yellow">
                  <Counter to={member.xpSeason} />
                </p>
                <p className="ax-label mt-2.5 text-[10px] text-white/55">season XP</p>
              </div>
              <button
                onClick={() => setQrOpen(true)}
                className="ax-cut-sm flex flex-col items-center justify-center border-2 border-white/25 px-5 transition-colors hover:bg-white/10"
              >
                <QrCode className="size-7" />
                <span className="ax-label mt-2 text-[10px] text-white/55">my code</span>
              </button>
            </div>
          </div>
        </Spotlight>

        <HazardRule height={8} />
      </div>

      <Modal
        open={qrOpen}
        onClose={() => setQrOpen(false)}
        title="Your check-in code"
        description="Show this at the door and a board member scans you in."
        size="sm"
      >
        <div className="flex flex-col items-center gap-4 py-2">
          <div className="border-2 border-[var(--border)] bg-white p-5">
            <QRCode value={member.qrCode || member.username} size={200} />
          </div>
          <code className="ax-figure text-2xl">{member.qrCode || member.username}</code>
        </div>
      </Modal>
    </>
  );
}

/* ── Quick stats: a scoreboard row ─────────────────────────── */

export function QuickStats({ data }: { data: DashboardVM }) {
  const { member } = data;
  const tiles = [
    { label: "Check-ins", value: member.attendanceCount, color: "#203FD7" },
    { label: "Volunteer hours", value: member.volunteerHours, color: "#3F9268" },
    { label: "Badges", value: data.badges.length, color: "#7C5CD6" },
    { label: "Season XP", value: member.xpSeason, color: "#FED501" },
  ];

  return (
    <div className="grid grid-cols-2 border-2 border-[var(--border)] bg-[var(--bg-elevated)] lg:grid-cols-4">
      {tiles.map((t, i) => (
        <div
          key={t.label}
          className={cn(
            "group relative px-5 py-7 sm:px-6",
            i % 2 === 0 && "border-r-2",
            i < 2 && "border-b-2 lg:border-b-0",
            "border-[var(--border)] lg:border-r-2 lg:last:border-r-0",
          )}
        >
          {/* the speed stripes rise through the tile on hover */}
          <span
            aria-hidden
            className="ax-stripes absolute inset-x-0 bottom-0 h-0 opacity-70 transition-[height] duration-300 group-hover:h-full"
            style={{ color: t.color }}
          />
          <p className="ax-figure relative text-4xl sm:text-5xl">
            <Counter to={t.value} />
          </p>
          <p className="ax-label relative mt-3 text-[10px] text-[var(--text-muted)]">{t.label}</p>
        </div>
      ))}
    </div>
  );
}

/* ── Next up ───────────────────────────────────────────────── */

export function NextUp({ data }: { data: DashboardVM }) {
  const router = useRouter();
  const { toast } = useToast();
  const [code, setCode] = React.useState("");
  const [pending, startTransition] = React.useTransition();
  const event = data.nextEvent;

  if (!event) {
    return (
      <Card className="h-full p-5">
        <PanelHead title="Next up" />
        <EmptyState
          icon={<CalendarDays className="size-5" />}
          title="Nothing booked"
          description="Register for a session and it shows up here with a countdown."
          action={
            <Link href="/events">
              <Button variant="spark" size="sm" icon={<ArrowRight className="size-3.5" />}>
                Browse events
              </Button>
            </Link>
          }
          className="py-8"
        />
      </Card>
    );
  }

  const meta = EVENT_TYPES.find((t) => t.key === event.type) ?? EVENT_TYPES[0];
  const date = new Date(event.startsAt);
  const start = date.getTime();
  const tracked = event.tracksAttendance !== false;
  const checkInOpen =
    tracked && Date.now() >= start - 30 * 60000 && Date.now() <= start + 3 * 3600000;

  return (
    <Card className="flex h-full flex-col">
      {/* discipline bar, as on a fixture card */}
      <div className="flex items-center justify-between px-4 py-2" style={{ background: deepColor(meta.color) }}>
        <span className="ax-label text-[10px] text-white">Next up</span>
        <span className="ax-label bg-ax-ink px-1.5 py-0.5 text-[10px] text-ax-yellow">
          {meta.label}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex gap-4">
          {/* the date is the loudest thing on the panel */}
          <div className="shrink-0 border-r-2 border-[var(--border)] pr-4 text-center">
            <p className="ax-figure text-4xl leading-none">{date.getDate()}</p>
            <p className="ax-label mt-1.5 text-[10px] text-[var(--text-muted)]">
              {date.toLocaleDateString("en-GB", { month: "short" })}
            </p>
            <p className="ax-label mt-2 text-[10px] text-[var(--text)]">
              {formatTime(event.startsAt)}
            </p>
          </div>

          <div className="min-w-0 flex-1">
            <Link href={`/events/${event.slug}`} className="group block">
              <h3 className="font-display text-xl leading-[0.95] group-hover:underline group-hover:decoration-ax-yellow group-hover:decoration-[3px] group-hover:underline-offset-4">
                {event.title}
              </h3>
            </Link>
            {event.venue && (
              <p className="mt-2 flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                <MapPin className="size-3.5 shrink-0" />
                <span className="truncate">{event.venue}</span>
              </p>
            )}
          </div>
        </div>

        <div className="mt-5 flex-1 border-y-2 border-[var(--border)] bg-[var(--bg-subtle)] px-4 py-4">
          <p className="ax-label mb-2.5 text-[10px] text-[var(--text-muted)]">Starts in</p>
          <Countdown to={event.startsAt} />
        </div>

        <div className="mt-5">
          {checkInOpen ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                startTransition(async () => {
                  const res = await checkInWithEventCode(code);
                  if (res.ok) {
                    toast(res.message ?? "Checked in.", "success");
                    setCode("");
                    router.refresh();
                  } else toast(res.error, "error");
                });
              }}
              className="space-y-2.5"
            >
              <p className="ax-label flex items-center gap-2 text-[10px] text-emerald-700 dark:text-emerald-300">
                <span aria-hidden className="size-2 bg-emerald-600" />
                Check-in is open
              </p>
              <div className="flex gap-2">
                <input
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="Event code"
                  aria-label="Event code"
                  className="ax-label w-full border-2 border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-2.5 text-[11px] focus:shadow-[3px_3px_0_0_var(--color-ax-yellow)] focus:outline-none"
                />
                <Button type="submit" variant="spark" loading={pending} disabled={!code.trim()}>
                  Check in
                </Button>
              </div>
            </form>
          ) : (
            <p className="border-2 border-dashed border-[var(--border-soft)] p-3 text-xs text-[var(--text-muted)]">
              {tracked
                ? "Check-in opens 30 minutes before. Show your QR code, or enter the event code here."
                : "No check-in for this one — nothing to scan, just turn up."}
            </p>
          )}
        </div>
      </div>
    </Card>
  );
}

/* ── Streak ────────────────────────────────────────────────── */

export function StreakWidget({ data }: { data: DashboardVM }) {
  const { member, streakWeeks } = data;
  const broken = member.streakWeeks === 0;

  return (
    <Card className="flex h-full flex-col p-5">
      <PanelHead title="Streak" action={<Flame weeks={member.streakWeeks} size={24} />} />

      <p className="ax-figure text-6xl">
        {member.streakWeeks}
        <span className="ax-label ml-2 align-top text-[11px] text-[var(--text-muted)]">
          {member.streakWeeks === 1 ? "week" : "weeks"}
        </span>
      </p>
      <p className="ax-label mt-3 text-[10px] text-[var(--text-muted)]">
        Longest {member.longestStreak} · {member.freezeTokens} freeze
        {member.freezeTokens === 1 ? "" : "s"} banked
      </p>

      <div className="mt-5 flex gap-1.5">
        {streakWeeks.map((w) => (
          <div key={w.key} className="flex-1 text-center" title={w.label}>
            <div
              className={cn(
                "h-9 border-2 border-[var(--border)] transition-colors",
                w.active ? "bg-ax-yellow" : "bg-[var(--bg-subtle)]",
              )}
            />
            <span className="ax-label mt-1.5 block text-[9px] text-[var(--text-muted)]">
              {w.label.split(" ")[0]}
            </span>
          </div>
        ))}
      </div>

      {broken ? (
        <div className="relative mt-5 flex flex-1 flex-col items-center justify-center overflow-hidden border-2 border-[var(--border)] bg-ax-ink p-5 text-center text-white">
          <div aria-hidden className="ax-stripes-diagonal absolute inset-0 text-white/[0.06]" />
          <Stamp size={104} />
          <p className="relative mt-4 font-display text-xl leading-[0.95]">
            You didn&apos;t quit.
            <br />
            You paused.
          </p>
          <Link href="/events" className="relative mt-5">
            <Button variant="spark" size="sm" icon={<ArrowRight className="size-3.5" />}>
              Line up again
            </Button>
          </Link>
        </div>
      ) : (
        <p className="mt-5 border-2 border-dashed border-[var(--border-soft)] p-3 text-xs text-[var(--text-muted)]">
          One qualifying activity a week keeps it alive. The week runs Saturday to Friday.
        </p>
      )}
    </Card>
  );
}

/* ── Activities ────────────────────────────────────────────── */

const REG_STATUS: Record<string, { label: string; color: string }> = {
  registered: { label: "Confirmed", color: "#3F9268" },
  waitlisted: { label: "Waitlist", color: "#E07B39" },
  attended: { label: "Attended", color: "#203FD7" },
  no_show: { label: "Missed", color: "#FF4D6D" },
};

export function MyActivities({ data }: { data: DashboardVM }) {
  if (!data.myActivities.length) {
    return (
      <Card className="h-full p-5">
        <PanelHead title="My activities" />
        <EmptyState
          title="No registrations yet"
          description="Everything you sign up for appears here."
          className="py-8"
        />
      </Card>
    );
  }

  return (
    <Card className="flex h-full flex-col p-5">
      <PanelHead
        title="My activities"
        action={<WidgetLink href="/dashboard/activities">See all</WidgetLink>}
      />

      {/* An editorial list rather than stacked cards: the date carries it. */}
      <ul className="flex-1 border-t-2 border-[var(--border)]">
        {data.myActivities.slice(0, 5).map((e) => {
          const status = REG_STATUS[e.registrationStatus] ?? REG_STATUS.registered;
          const date = new Date(e.startsAt);
          return (
            <li key={e._id} className="border-b-2 border-[var(--border)]">
              <Link
                href={`/events/${e.slug}`}
                className="group flex items-center gap-3.5 py-3 transition-colors hover:bg-[var(--bg-subtle)]"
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
                    {formatTime(e.startsAt)} · {e.venue || "TBA"}
                  </span>
                </span>
                <Chip color={status.color} dot className="shrink-0">
                  {status.label}
                </Chip>
              </Link>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

/* ── Announcements ─────────────────────────────────────────── */

export function Announcements({ data }: { data: DashboardVM }) {
  const [open, setOpen] = React.useState<DashboardVM["announcements"][number] | null>(null);
  const [read, setRead] = React.useState<Set<string>>(new Set());

  function openItem(a: DashboardVM["announcements"][number]) {
    setOpen(a);
    if (a.unread && !read.has(a._id)) {
      setRead(new Set([...read, a._id]));
      void markAnnouncementRead(a._id);
    }
  }

  const unreadCount = data.announcements.filter((a) => a.unread && !read.has(a._id)).length;

  return (
    <>
      <Card className="flex h-full flex-col p-5">
        <PanelHead
          title="Announcements"
          icon={<Megaphone className="size-4" />}
          action={
            unreadCount > 0 ? (
              <Chip color="#D4B000" dot>
                {unreadCount} new
              </Chip>
            ) : undefined
          }
        />

        {data.announcements.length ? (
          <ul className="flex-1 border-t-2 border-[var(--border)]">
            {data.announcements.slice(0, 4).map((a, i) => {
              const isUnread = a.unread && !read.has(a._id);
              return (
                <li key={a._id} className="border-b-2 border-[var(--border)]">
                  <button
                    onClick={() => openItem(a)}
                    className="group relative flex w-full items-start gap-4 overflow-hidden py-3.5 text-left"
                  >
                    <span
                      aria-hidden
                      className="absolute inset-y-0 left-0 w-0 bg-ax-yellow/15 transition-[width] duration-300 ease-out group-hover:w-full"
                    />
                    <span
                      className={cn(
                        "ax-figure relative w-7 shrink-0 text-xl",
                        isUnread ? "text-[var(--text)]" : "text-[var(--text-muted)]",
                      )}
                    >
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="relative min-w-0 flex-1">
                      <span className="flex items-center gap-1.5">
                        <span className="truncate font-condensed text-base font-semibold leading-tight">
                          {a.title}
                        </span>
                        {a.pinned && <Pin className="size-3 shrink-0" />}
                        {isUnread && <span aria-hidden className="size-2 shrink-0 bg-ax-yellow" />}
                      </span>
                      <span className="mt-1 line-clamp-2 block text-xs text-[var(--text-muted)]">
                        {a.body}
                      </span>
                      <span className="ax-label mt-1.5 block text-[9px] text-[var(--text-muted)]">
                        {relativeTime(a.publishAt)}
                      </span>
                    </span>
                    <ArrowUpRight className="relative mt-1 size-4 shrink-0 text-[var(--text-muted)] transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState title="Nothing yet" description="Board updates land here." className="py-8" />
        )}
      </Card>

      <Modal open={Boolean(open)} onClose={() => setOpen(null)} title={open?.title}>
        <p className="whitespace-pre-line text-sm leading-relaxed text-[var(--text-muted)]">
          {open?.body}
        </p>
        {open?.image && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={open.image} alt="" className="mt-4 w-full border-2 border-[var(--border)]" />
        )}
        <p className="ax-label mt-5 border-t-2 border-[var(--border)] pt-4 text-[10px] text-[var(--text-muted)]">
          {open && formatDate(open.publishAt, true)}
        </p>
      </Modal>
    </>
  );
}

/* ── Recommended ───────────────────────────────────────────── */

export function Recommended({ data }: { data: DashboardVM }) {
  if (!data.recommended.length) return null;

  return (
    <Card className="p-5">
      <PanelHead
        title="Recommended for you"
        icon={<Sparkles className="size-4" />}
        action={
          <span className="ax-label hidden shrink-0 text-[9px] text-[var(--text-muted)] sm:block">
            From your interests and turnout
          </span>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        {data.recommended.map((e) => {
          const meta = EVENT_TYPES.find((t) => t.key === e.type) ?? EVENT_TYPES[0];
          const date = new Date(e.startsAt);
          return (
            <Link key={e._id} href={`/events/${e.slug}`} className="group block h-full">
              <div className="flex h-full flex-col border-2 border-[var(--border)] transition-all duration-200 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[5px_5px_0_0_var(--edge)]">
                <div
                  className="flex items-center justify-between px-3 py-1.5"
                  style={{ background: deepColor(meta.color) }}
                >
                  <span className="ax-label text-[9px] text-white">{meta.label}</span>
                  <span className="ax-label bg-ax-ink px-1.5 py-0.5 text-[9px] text-ax-yellow">
                    +{e.xpValue ?? 0} XP
                  </span>
                </div>
                <div className="flex flex-1 gap-3 p-3.5">
                  <span className="flex w-9 shrink-0 flex-col items-center border-r-2 border-[var(--border)] pr-3">
                    <span className="ax-figure text-2xl leading-none">{date.getDate()}</span>
                    <span className="ax-label mt-1 text-[9px] text-[var(--text-muted)]">
                      {date.toLocaleDateString("en-GB", { month: "short" })}
                    </span>
                  </span>
                  <p className="min-w-0 flex-1 font-display text-base leading-[0.98] group-hover:underline group-hover:decoration-ax-yellow group-hover:decoration-[3px] group-hover:underline-offset-4">
                    {e.title}
                  </p>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </Card>
  );
}

/* ── Mini leaderboard ──────────────────────────────────────── */

export function MiniLeaderboard({ data }: { data: DashboardVM }) {
  return (
    <Card className="flex h-full flex-col p-5">
      <PanelHead
        title="Leaderboard"
        icon={<Trophy className="size-4" />}
        action={<WidgetLink href="/leaderboard">Full board</WidgetLink>}
      />

      <ul className="border-t-2 border-[var(--border)]">
        {data.miniLeaderboard.map((l, i) => (
          <li
            key={l._id}
            className="group flex items-center gap-3 border-b-2 border-[var(--border)] py-2.5 transition-colors hover:bg-ax-yellow"
          >
            <span
              className={cn(
                "ax-figure w-7 shrink-0 text-2xl group-hover:text-ax-ink",
                i === 0 ? "text-[var(--accent)]" : "text-[var(--text-muted)]",
              )}
            >
              {String(l.rank).padStart(2, "0")}
            </span>
            <Avatar name={l.name} src={l.avatar} size={28} />
            <span className="min-w-0 flex-1 truncate font-condensed text-base font-semibold group-hover:text-ax-ink">
              {l.name}
            </span>
            <span className="ax-figure text-lg group-hover:text-ax-ink">
              {compactNumber(l.xpSeason)}
            </span>
          </li>
        ))}
      </ul>

      {/* The member's own line, called out as a scoreboard row. */}
      <div className="mt-4 flex items-center gap-3 border-2 border-[var(--border)] bg-ax-ink px-3 py-2.5 text-white">
        <span className="ax-figure w-7 shrink-0 text-2xl text-ax-yellow">
          {String(data.member.rank).padStart(2, "0")}
        </span>
        <span className="ax-label min-w-0 flex-1 truncate text-[11px]">You</span>
        <span className="ax-figure text-lg text-ax-yellow">
          {compactNumber(data.member.xpSeason)}
        </span>
      </div>
    </Card>
  );
}

/* ── Badge shelf ───────────────────────────────────────────── */

export function BadgeShelf({ data }: { data: DashboardVM }) {
  return (
    <Card className="flex h-full flex-col p-5">
      <PanelHead
        title="Badges"
        action={<WidgetLink href="/dashboard/progress">All badges</WidgetLink>}
      />

      {data.badges.length ? (
        <div className="grid grid-cols-4 gap-3">
          {data.badges.slice(0, 4).map((b) => {
            const color = RARITY_COLOR[b.rarity as Rarity] ?? "#9AA3B8";
            return (
              <div key={b.slug} className="text-center" title={b.description}>
                <span
                  className="flex aspect-square w-full items-center justify-center border-2 border-[var(--border)]"
                  style={{
                    background: `color-mix(in srgb, ${color} 18%, var(--bg-elevated))`,
                    color,
                  }}
                >
                  <LucideIcon name={b.icon} className="size-6" />
                </span>
                <span className="ax-label mt-2 block truncate text-[9px] text-[var(--text-muted)]">
                  {b.name}
                </span>
              </div>
            );
          })}
        </div>
      ) : (
        <p className="text-sm text-[var(--text-muted)]">
          No badges yet. Show up to a few sessions and they start unlocking.
        </p>
      )}

      {data.nextBadge && (
        <div className="mt-auto flex items-center gap-3 border-2 border-dashed border-[var(--border-soft)] p-3">
          <span className="flex size-10 shrink-0 items-center justify-center border-2 border-[var(--border-soft)] bg-[var(--bg-subtle)] text-[var(--text-muted)]">
            <Lock className="size-4" />
          </span>
          <span className="min-w-0">
            <span className="ax-label block text-[9px] text-[var(--text-muted)]">Next up</span>
            <span className="block truncate font-condensed text-base font-semibold leading-tight">
              {data.nextBadge.name}
            </span>
          </span>
        </div>
      )}
    </Card>
  );
}

/* ── Open trivia ───────────────────────────────────────────── */

/** Three states, one shape: a coloured status bar over a bordered panel. */
function TriviaPanel({
  tone,
  status,
  title,
  ink,
  children,
}: {
  tone: string;
  /** For a light tone: ink text on the tone itself, rather than white on a deepened one. */
  ink?: boolean;
  status: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex h-full flex-col border-2 border-[var(--border)]">
      <div className="px-3.5 py-1.5" style={{ background: ink ? tone : deepColor(tone) }}>
        <span className={cn("ax-label text-[9px]", ink ? "text-ax-ink" : "text-white")}>{status}</span>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <p className="font-display text-lg leading-[0.98]">{title}</p>
        {children}
      </div>
    </div>
  );
}

export function OpenTrivia({ data }: { data: DashboardVM }) {
  const now = Date.now();
  const live = data.openQuizzes.filter(
    (q) => now >= new Date(q.opensAt).getTime() && now <= new Date(q.closesAt).getTime(),
  );
  const upcoming = data.openQuizzes.filter((q) => now < new Date(q.opensAt).getTime());
  const results = data.openQuizzes.filter((q) => q.status === "published");

  if (!live.length && !upcoming.length && !results.length) return null;

  return (
    <Card className="p-5">
      <PanelHead title="Trivia" icon={<Brain className="size-4" />} />

      <div className="grid gap-4 sm:grid-cols-3">
        {live.map((q) => (
          <TriviaPanel key={q._id} tone="#3F9268" status="Open now" title={q.title}>
            <p className="ax-label mt-2.5 text-[10px] text-[var(--text-muted)]">
              Closes in <Countdown to={q.closesAt} compact />
            </p>
            {q.attempted ? (
              <p className="ax-label mt-auto pt-4 text-[10px] text-emerald-700 dark:text-emerald-300">
                Submitted — results after close
              </p>
            ) : (
              <Link href={`/trivia/${q.slug}`} className="mt-auto block pt-4">
                <Button variant="spark" size="sm" className="w-full">
                  Start quiz
                </Button>
              </Link>
            )}
          </TriviaPanel>
        ))}

        {upcoming.map((q) => (
          <TriviaPanel key={q._id} tone="#FED501" ink status="Opens soon" title={q.title}>
            <p className="ax-label mt-2.5 text-[10px] text-[var(--text-muted)]">
              {formatDate(q.opensAt)} · {formatTime(q.opensAt)}
            </p>
            <p className="ax-label mt-auto pt-4 text-[10px] text-[var(--text-muted)]">
              Opens in <Countdown to={q.opensAt} compact />
            </p>
          </TriviaPanel>
        ))}

        {results.slice(0, 1).map((q) => (
          <Link key={q._id} href={`/trivia/${q.slug}`} className="group block h-full">
            <div className="h-full transition-all duration-200 group-hover:-translate-x-0.5 group-hover:-translate-y-0.5 group-hover:shadow-[5px_5px_0_0_var(--edge)]">
              <TriviaPanel tone="#7C5CD6" status="Results out" title={q.title}>
                <p className="ax-label mt-auto flex items-center gap-1.5 pt-4 text-[10px] text-[var(--text)]">
                  See the leaderboard <ArrowRight className="size-3" />
                </p>
              </TriviaPanel>
            </div>
          </Link>
        ))}
      </div>
    </Card>
  );
}
