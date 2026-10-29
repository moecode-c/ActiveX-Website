"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import QRCode from "react-qr-code";
import * as Icons from "lucide-react";
import {
  ArrowRight,
  Brain,
  CalendarDays,
  ChevronRight,
  Lock,
  MapPin,
  Megaphone,
  QrCode,
  Sparkles,
  Trophy,
  Zap,
} from "lucide-react";
import { Avatar, Button, Card, Chip, EmptyState, Progress } from "@/components/ui";
import { Modal, useToast } from "@/components/ui/overlays";
import { Countdown, Counter, Reveal } from "@/components/motion";
import { Flame, LevelRing, Stamp } from "@/components/brand";
import { markAnnouncementRead } from "@/app/actions/content";
import { checkInWithEventCode } from "@/app/actions/events";
import { EVENT_TYPES, RARITY_COLOR, type Rarity } from "@/lib/constants";
import { cn, compactNumber, formatDate, formatTime, relativeTime } from "@/lib/utils";
import type { DashboardVM } from "@/lib/member-queries";

function LucideIcon({ name, className }: { name: string; className?: string }) {
  const Cmp = (Icons as unknown as Record<string, React.ComponentType<{ className?: string }>>)[name];
  const Final = Cmp ?? Icons.Award;
  return <Final className={className} />;
}

/* ── Hero strip ────────────────────────────────────────────── */

export function HeroStrip({ data }: { data: DashboardVM }) {
  const { member, level } = data;
  const [qrOpen, setQrOpen] = React.useState(false);

  return (
    <>
      <Card className="relative overflow-hidden">
        <div
          className="absolute inset-0"
          style={{ background: "linear-gradient(120deg, #203FD7 0%, #162B93 100%)" }}
        />
        <div className="ax-grid-bg absolute inset-0 opacity-10" />

        <div className="relative flex flex-col gap-6 p-6 text-white sm:flex-row sm:items-center sm:p-8">
          <LevelRing
            progress={level.progress}
            size={108}
            stroke={8}
            color={level.level.color}
            className="shrink-0"
          >
            <Avatar name={member.name} src={member.avatar} size={76} />
          </LevelRing>

          <div className="min-w-0 flex-1">
            <p className="text-xs uppercase tracking-wider text-white/60">
              {member.departmentName ?? "Club-wide"}
            </p>
            <h1 className="mt-1 font-display text-2xl font-extrabold sm:text-3xl">
              {member.name}
            </h1>
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <Chip
                className="border-white/25 bg-white/15 text-white"
                style={{ color: level.level.color }}
              >
                {level.level.name}
              </Chip>
              <Chip className="border-white/25 bg-white/15 text-white">
                Rank #{member.rank}
              </Chip>
              <span className="flex items-center gap-1 text-sm font-semibold">
                <Flame weeks={member.streakWeeks} size={18} />
                {member.streakWeeks}-week streak
              </span>
            </div>

            <div className="mt-4 max-w-md">
              <div className="mb-1.5 flex items-center justify-between text-xs text-white/75">
                <span>
                  <Counter to={member.xpLifetime} /> XP lifetime
                </span>
                {level.next && (
                  <span>
                    {level.xpToNext.toLocaleString()} to {level.next.name}
                  </span>
                )}
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-white/20">
                <motion.div
                  className="h-full rounded-full"
                  style={{ background: level.level.color }}
                  initial={{ width: 0 }}
                  animate={{ width: `${level.progress}%` }}
                  transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
                />
              </div>
            </div>
          </div>

          <div className="flex shrink-0 gap-3">
            <div className="rounded-xl border border-white/15 bg-white/10 p-4 text-center backdrop-blur">
              <p className="font-display text-xl font-extrabold">
                <Counter to={member.xpSeason} />
              </p>
              <p className="mt-0.5 text-[10px] uppercase tracking-wider text-white/65">
                season XP
              </p>
            </div>
            <button
              onClick={() => setQrOpen(true)}
              className="flex flex-col items-center justify-center rounded-xl border border-white/15 bg-white/10 p-4 backdrop-blur transition-colors hover:bg-white/20"
            >
              <QrCode className="size-6" />
              <span className="mt-1 text-[10px] uppercase tracking-wider text-white/65">
                my code
              </span>
            </button>
          </div>
        </div>
      </Card>

      <Modal
        open={qrOpen}
        onClose={() => setQrOpen(false)}
        title="Your check-in code"
        description="Show this at the door and a board member scans you in."
        size="sm"
      >
        <div className="flex flex-col items-center gap-4 py-2">
          <div className="rounded-2xl bg-white p-5">
            <QRCode value={member.qrCode || member.username} size={200} />
          </div>
          <code className="font-display text-lg font-bold tracking-wider">
            {member.qrCode || member.username}
          </code>
        </div>
      </Modal>
    </>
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
        <h2 className="font-display font-bold">Next up</h2>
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
  const start = new Date(event.startsAt).getTime();
  const checkInOpen = Date.now() >= start - 30 * 60000 && Date.now() <= start + 3 * 3600000;

  return (
    <Card className="flex h-full flex-col p-5">
      <div className="flex items-start justify-between gap-2">
        <h2 className="font-display font-bold">Next up</h2>
        <Chip color={meta.color} dot>
          {meta.label}
        </Chip>
      </div>

      <Link href={`/events/${event.slug}`} className="group mt-3 block">
        <h3 className="font-display text-lg font-bold transition-colors group-hover:text-ax-blue dark:group-hover:text-ax-yellow">
          {event.title}
        </h3>
      </Link>

      <div className="mt-2 space-y-1 text-sm text-[var(--text-muted)]">
        <p className="flex items-center gap-2">
          <CalendarDays className="size-3.5" />
          {formatDate(event.startsAt)} · {formatTime(event.startsAt)}
        </p>
        {event.venue && (
          <p className="flex items-center gap-2">
            <MapPin className="size-3.5" />
            {event.venue}
          </p>
        )}
      </div>

      <div className="mt-4 flex-1">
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
            className="space-y-2"
          >
            <p className="text-xs font-medium text-emerald-600">Check-in is open</p>
            <div className="flex gap-2">
              <input
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="Event code"
                className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-2 text-sm uppercase tracking-wider focus:border-ax-blue focus:outline-none"
              />
              <Button type="submit" variant="spark" loading={pending} disabled={!code.trim()}>
                Check in
              </Button>
            </div>
          </form>
        ) : (
          <p className="rounded-xl bg-[var(--bg-subtle)] p-3 text-xs text-[var(--text-muted)]">
            Check-in opens 30 minutes before. Show your QR code, or enter the event code here.
          </p>
        )}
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
      <div className="flex items-start justify-between">
        <h2 className="font-display font-bold">Streak</h2>
        <Flame weeks={member.streakWeeks} size={26} />
      </div>

      <p className="mt-2 font-display text-3xl font-extrabold tabular-nums">
        {member.streakWeeks}
        <span className="ml-1 text-base font-bold text-[var(--text-muted)]">
          {member.streakWeeks === 1 ? "week" : "weeks"}
        </span>
      </p>
      <p className="text-xs text-[var(--text-muted)]">
        Longest: {member.longestStreak} weeks · {member.freezeTokens} freeze
        {member.freezeTokens === 1 ? "" : "s"} banked
      </p>

      <div className="mt-4 flex gap-1.5">
        {streakWeeks.map((w) => (
          <div key={w.key} className="flex-1 text-center" title={w.label}>
            <div
              className={cn(
                "h-8 rounded-lg border transition-colors",
                w.active
                  ? "border-transparent bg-gradient-to-b from-orange-400 to-ax-yellow"
                  : "border-[var(--border)] bg-[var(--bg-subtle)]",
              )}
            />
            <span className="mt-1 block text-[9px] text-[var(--text-muted)]">
              {w.label.split(" ")[0]}
            </span>
          </div>
        ))}
      </div>

      {broken ? (
        <div className="mt-5 flex flex-1 flex-col items-center justify-center rounded-xl bg-[var(--bg-subtle)] p-4 text-center">
          <Stamp size={92} className="opacity-90" />
          <p className="mt-3 font-display text-sm font-bold">
            You didn&apos;t QUIT. You paused.
          </p>
          <Link href="/events" className="mt-3">
            <Button variant="spark" size="sm" icon={<ArrowRight className="size-3.5" />}>
              Line up again
            </Button>
          </Link>
        </div>
      ) : (
        <p className="mt-4 rounded-xl bg-[var(--bg-subtle)] p-3 text-xs text-[var(--text-muted)]">
          One qualifying activity a week keeps it alive. The week runs Saturday to Friday.
        </p>
      )}
    </Card>
  );
}

/* ── Activities ────────────────────────────────────────────── */

const REG_STATUS: Record<string, { label: string; color: string }> = {
  registered: { label: "Confirmed", color: "#4C9F70" },
  waitlisted: { label: "Waitlist", color: "#E07B39" },
  attended: { label: "Attended", color: "#203FD7" },
  no_show: { label: "Missed", color: "#FF4D6D" },
};

export function MyActivities({ data }: { data: DashboardVM }) {
  if (!data.myActivities.length) {
    return (
      <Card className="h-full p-5">
        <h2 className="font-display font-bold">My activities</h2>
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
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-display font-bold">My activities</h2>
        <Link
          href="/dashboard/activities"
          className="text-xs font-medium text-ax-blue hover:underline dark:text-ax-yellow"
        >
          See all
        </Link>
      </div>

      <ul className="flex-1 divide-y divide-[var(--border)]">
        {data.myActivities.slice(0, 5).map((e) => {
          const status = REG_STATUS[e.registrationStatus] ?? REG_STATUS.registered;
          return (
            <li key={e._id}>
              <Link
                href={`/events/${e.slug}`}
                className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-3 transition-colors hover:bg-[var(--bg-subtle)]"
              >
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
        <div className="mb-3 flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-display font-bold">
            <Megaphone className="size-4" />
            Announcements
          </h2>
          {unreadCount > 0 && (
            <Chip color="#FED501" dot>
              {unreadCount} new
            </Chip>
          )}
        </div>

        {data.announcements.length ? (
          <ul className="flex-1 divide-y divide-[var(--border)]">
            {data.announcements.slice(0, 4).map((a) => {
              const isUnread = a.unread && !read.has(a._id);
              return (
                <li key={a._id}>
                  <button
                    onClick={() => openItem(a)}
                    className="-mx-2 flex w-full items-start gap-2.5 rounded-lg px-2 py-3 text-left transition-colors hover:bg-[var(--bg-subtle)]"
                  >
                    <span
                      className={cn(
                        "mt-1.5 size-2 shrink-0 rounded-full",
                        isUnread ? "bg-ax-yellow" : "bg-transparent",
                      )}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5">
                        <span className="truncate text-sm font-semibold">{a.title}</span>
                        {a.pinned && <Icons.Pin className="size-3 shrink-0 text-ax-yellow-600" />}
                      </span>
                      <span className="mt-0.5 line-clamp-2 block text-xs text-[var(--text-muted)]">
                        {a.body}
                      </span>
                      <span className="mt-1 block text-[11px] text-[var(--text-muted)]">
                        {relativeTime(a.publishAt)}
                      </span>
                    </span>
                    <ChevronRight className="mt-1 size-4 shrink-0 text-[var(--text-muted)]" />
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
          <img src={open.image} alt="" className="mt-4 w-full rounded-xl" />
        )}
        <p className="mt-5 border-t border-[var(--border)] pt-4 text-xs text-[var(--text-muted)]">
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
      <div className="mb-3 flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-display font-bold">
          <Sparkles className="size-4 text-ax-yellow-600" />
          Recommended for you
        </h2>
        <span className="text-[11px] text-[var(--text-muted)]">
          Based on your interests and what you attend
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {data.recommended.map((e) => {
          const meta = EVENT_TYPES.find((t) => t.key === e.type) ?? EVENT_TYPES[0];
          return (
            <Link key={e._id} href={`/events/${e.slug}`} className="group">
              <div className="h-full rounded-xl border border-[var(--border)] p-3.5 transition-all hover:-translate-y-0.5 hover:border-ax-blue-300 hover:shadow-[var(--shadow-ax)]">
                <Chip color={meta.color} dot>
                  {meta.label}
                </Chip>
                <p className="mt-2.5 line-clamp-2 text-sm font-semibold transition-colors group-hover:text-ax-blue dark:group-hover:text-ax-yellow">
                  {e.title}
                </p>
                <p className="mt-1.5 text-[11px] text-[var(--text-muted)]">
                  {formatDate(e.startsAt)} · +{e.xpValue ?? 0} XP
                </p>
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
  const medals = ["#FED501", "#C0C7D6", "#CD7F32"];

  return (
    <Card className="flex h-full flex-col p-5">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-display font-bold">
          <Trophy className="size-4" />
          Leaderboard
        </h2>
        <Link
          href="/leaderboard"
          className="text-xs font-medium text-ax-blue hover:underline dark:text-ax-yellow"
        >
          Full board
        </Link>
      </div>

      <ul className="space-y-2">
        {data.miniLeaderboard.map((l, i) => (
          <li key={l._id} className="flex items-center gap-2.5">
            <span
              className="flex size-6 shrink-0 items-center justify-center rounded-md font-display text-[11px] font-bold text-ax-ink"
              style={{ background: medals[i] ?? "var(--bg-subtle)" }}
            >
              {l.rank}
            </span>
            <Avatar name={l.name} src={l.avatar} size={26} />
            <span className="min-w-0 flex-1 truncate text-sm font-medium">{l.name}</span>
            <span className="font-display text-sm font-bold tabular-nums">
              {compactNumber(l.xpSeason)}
            </span>
          </li>
        ))}
      </ul>

      <div className="mt-4 flex items-center gap-2.5 rounded-xl bg-ax-yellow-50 p-3 dark:bg-ax-ink-700">
        <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-ax-blue font-display text-[11px] font-bold text-white">
          {data.member.rank}
        </span>
        <span className="min-w-0 flex-1 truncate text-sm font-semibold">You</span>
        <span className="font-display text-sm font-bold tabular-nums">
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
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-display font-bold">Badges</h2>
        <Link
          href="/dashboard/progress"
          className="text-xs font-medium text-ax-blue hover:underline dark:text-ax-yellow"
        >
          All badges
        </Link>
      </div>

      {data.badges.length ? (
        <div className="flex flex-wrap gap-3">
          {data.badges.slice(0, 4).map((b) => {
            const color = RARITY_COLOR[b.rarity as Rarity] ?? "#9AA3B8";
            return (
              <div key={b.slug} className="text-center" title={b.description}>
                <span
                  className="flex size-12 items-center justify-center rounded-2xl"
                  style={{
                    background: `color-mix(in srgb, ${color} 16%, transparent)`,
                    color,
                    boxShadow: `0 0 20px -6px ${color}`,
                  }}
                >
                  <LucideIcon name={b.icon} className="size-5" />
                </span>
                <span className="mt-1.5 block max-w-14 truncate text-[10px] text-[var(--text-muted)]">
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
        <div className="mt-auto flex items-center gap-3 rounded-xl border border-dashed border-[var(--border-strong)] p-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[var(--bg-subtle)] text-[var(--text-muted)]">
            <Lock className="size-4" />
          </span>
          <span className="min-w-0">
            <span className="block text-xs font-semibold">Next: {data.nextBadge.name}</span>
            <span className="block truncate text-[11px] text-[var(--text-muted)]">
              {data.nextBadge.description}
            </span>
          </span>
        </div>
      )}
    </Card>
  );
}

/* ── Open trivia ───────────────────────────────────────────── */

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
      <h2 className="mb-3 flex items-center gap-2 font-display font-bold">
        <Brain className="size-4" />
        Trivia
      </h2>

      <div className="grid gap-3 sm:grid-cols-3">
        {live.map((q) => (
          <div
            key={q._id}
            className="rounded-xl border border-emerald-400/50 bg-emerald-50 p-4 dark:bg-emerald-950/30"
          >
            <Chip color="#4C9F70" dot>
              Open now
            </Chip>
            <p className="mt-2.5 font-display font-bold">{q.title}</p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Closes in <Countdown to={q.closesAt} compact />
            </p>
            {q.attempted ? (
              <p className="mt-3 text-xs font-medium text-emerald-700 dark:text-emerald-200">
                Submitted — results after close
              </p>
            ) : (
              <Link href={`/trivia/${q.slug}`} className="mt-3 block">
                <Button variant="spark" size="sm" className="w-full">
                  Start quiz
                </Button>
              </Link>
            )}
          </div>
        ))}

        {upcoming.map((q) => (
          <div key={q._id} className="rounded-xl border border-[var(--border)] p-4">
            <Chip color="#FED501" dot>
              Opens soon
            </Chip>
            <p className="mt-2.5 font-display font-bold">{q.title}</p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              {formatDate(q.opensAt)} at {formatTime(q.opensAt)}
            </p>
            <p className="mt-2 text-xs text-[var(--text-muted)]">
              Opens in <Countdown to={q.opensAt} compact />
            </p>
          </div>
        ))}

        {results.slice(0, 1).map((q) => (
          <Link key={q._id} href={`/trivia/${q.slug}`} className="group">
            <div className="h-full rounded-xl border border-[var(--border)] p-4 transition-all hover:border-ax-blue-300">
              <Chip color="#7C5CD6" dot>
                Results out
              </Chip>
              <p className="mt-2.5 font-display font-bold transition-colors group-hover:text-ax-blue dark:group-hover:text-ax-yellow">
                {q.title}
              </p>
              <p className="mt-1 flex items-center gap-1 text-xs text-[var(--text-muted)]">
                See the leaderboard <ArrowRight className="size-3" />
              </p>
            </div>
          </Link>
        ))}
      </div>
    </Card>
  );
}

/* ── Quick stats ───────────────────────────────────────────── */

export function QuickStats({ data }: { data: DashboardVM }) {
  const { member } = data;
  const tiles = [
    { label: "Check-ins", value: member.attendanceCount, icon: CalendarDays, color: "#203FD7" },
    { label: "Volunteer hours", value: member.volunteerHours, icon: Icons.HeartHandshake, color: "#4C9F70" },
    { label: "Badges", value: data.badges.length, icon: Icons.Award, color: "#7C5CD6" },
    { label: "Season XP", value: member.xpSeason, icon: Zap, color: "#FED501" },
  ];

  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {tiles.map(({ label, value, icon: Icon, color }) => (
        <Card key={label} className="p-4">
          <span
            className="flex size-9 items-center justify-center rounded-xl"
            style={{ background: `color-mix(in srgb, ${color} 14%, transparent)`, color }}
          >
            <Icon className="size-4" />
          </span>
          <p className="mt-3 font-display text-2xl font-extrabold tabular-nums">
            <Counter to={value} />
          </p>
          <p className="text-xs text-[var(--text-muted)]">{label}</p>
        </Card>
      ))}
    </div>
  );
}
