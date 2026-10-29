"use client";

import * as React from "react";
import Link from "next/link";
import { CalendarDays, MapPin, Users, Lock } from "lucide-react";
import * as Icons from "lucide-react";
import { Card, Chip, Progress } from "@/components/ui";
import { Tilt } from "@/components/motion";
import { cn, formatDate, formatTime } from "@/lib/utils";
import { EVENT_TYPES, RARITY_COLOR, SPONSOR_TIERS } from "@/lib/constants";
import type { BadgeVM, EventVM, LeaderVM, SponsorVM } from "@/lib/types";

function LucideIcon({ name, className }: { name: string; className?: string }) {
  const Cmp = (Icons as unknown as Record<string, React.ComponentType<{ className?: string }>>)[
    name
  ];
  const Fallback = Icons.Award;
  const Final = Cmp ?? Fallback;
  return <Final className={className} />;
}

/* ── Event card ────────────────────────────────────────────── */

export type EventCardData = EventVM;

export function EventCard({ event, className }: { event: EventCardData; className?: string }) {
  const meta = EVENT_TYPES.find((t) => t.key === event.type) ?? EVENT_TYPES[0];
  const full = Boolean(event.capacity && (event.registeredCount ?? 0) >= event.capacity);
  const past = new Date(event.startsAt) < new Date();

  return (
    <Link href={`/events/${event.slug}`} className={cn("group block", className)}>
      <Card interactive className="h-full overflow-hidden">
        <div
          className="relative h-28 overflow-hidden"
          style={{
            background: `linear-gradient(135deg, ${meta.color}22 0%, ${meta.color}08 60%, transparent 100%)`,
          }}
        >
          {event.coverImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={event.coverImage}
              alt=""
              className="size-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
          ) : (
            <div className="ax-grid-bg size-full opacity-60" />
          )}
          <div className="absolute left-3 top-3 flex gap-1.5">
            <Chip color={meta.color} dot className="bg-[var(--bg-elevated)]/90 backdrop-blur">
              {meta.label}
            </Chip>
            {past && <Chip className="bg-[var(--bg-elevated)]/90 backdrop-blur">Past</Chip>}
          </div>
          {Boolean(event.xpValue) && (
            <span className="absolute right-3 top-3 rounded-full bg-ax-yellow px-2.5 py-0.5 text-xs font-bold text-ax-ink">
              +{event.xpValue} XP
            </span>
          )}
        </div>

        <div className="p-4">
          <h3 className="font-display text-base font-bold leading-snug transition-colors group-hover:text-ax-blue dark:group-hover:text-ax-yellow">
            {event.title}
          </h3>

          <div className="mt-3 space-y-1.5 text-sm text-[var(--text-muted)]">
            <p className="flex items-center gap-2">
              <CalendarDays className="size-3.5 shrink-0" />
              {formatDate(event.startsAt)} · {formatTime(event.startsAt)}
            </p>
            {event.venue && (
              <p className="flex items-center gap-2">
                <MapPin className="size-3.5 shrink-0" />
                <span className="truncate">{event.venue}</span>
              </p>
            )}
          </div>

          {Boolean(event.capacity) && (
            <div className="mt-4">
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 text-[var(--text-muted)]">
                  <Users className="size-3.5" />
                  {event.registeredCount ?? 0} / {event.capacity}
                </span>
                <span className={cn("font-medium", full ? "text-rose-500" : "text-emerald-600")}>
                  {full ? "Waitlist only" : `${(event.capacity ?? 0) - (event.registeredCount ?? 0)} spots left`}
                </span>
              </div>
              <Progress
                value={((event.registeredCount ?? 0) / (event.capacity || 1)) * 100}
                height={5}
                barClassName={full ? "from-rose-400 to-rose-500" : undefined}
              />
            </div>
          )}
        </div>
      </Card>
    </Link>
  );
}

/* ── Badge card ────────────────────────────────────────────── */

export type BadgeCardData = BadgeVM;

export function BadgeCard({
  badge,
  locked,
  className,
}: {
  badge: BadgeCardData;
  locked?: boolean;
  className?: string;
}) {
  const color = RARITY_COLOR[badge.rarity];
  const isLocked = locked ?? !badge.earned;

  return (
    <Tilt intensity={8} className={cn("h-full", className)}>
      <Card
        className={cn(
          "relative h-full overflow-hidden p-4 text-center transition-all duration-300",
          isLocked && "opacity-55 grayscale",
        )}
        style={{
          borderColor: isLocked ? undefined : `color-mix(in srgb, ${color} 45%, transparent)`,
        }}
      >
        {badge.rarity === "legendary" && !isLocked && (
          <span className="ax-holo pointer-events-none absolute inset-0 opacity-[0.14]" />
        )}

        <span
          className="relative mx-auto flex size-14 items-center justify-center rounded-2xl"
          style={{
            background: `color-mix(in srgb, ${color} 16%, transparent)`,
            color,
            boxShadow: isLocked ? undefined : `0 0 24px -6px ${color}`,
          }}
        >
          {isLocked ? <Lock className="size-5" /> : <LucideIcon name={badge.icon} className="size-6" />}
        </span>

        <h4 className="relative mt-3 font-display text-sm font-bold">{badge.name}</h4>
        <p className="relative mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
          {badge.description}
        </p>

        <div className="relative mt-3 flex items-center justify-center gap-2">
          <Chip color={color} className="capitalize">
            {badge.rarity}
          </Chip>
          {typeof badge.holders === "number" && (
            <span className="text-[11px] text-[var(--text-muted)]">{badge.holders} earned</span>
          )}
        </div>
      </Card>
    </Tilt>
  );
}

/* ── Sponsor card ──────────────────────────────────────────── */

export type SponsorCardData = SponsorVM;

export function SponsorCard({
  sponsor,
  signedIn,
  className,
}: {
  sponsor: SponsorCardData;
  signedIn?: boolean;
  className?: string;
}) {
  const tier = SPONSOR_TIERS.find((t) => t.key === sponsor.tier) ?? SPONSOR_TIERS[3];
  const big = tier.weight >= 3;

  return (
    <Card
      interactive
      className={cn("group flex flex-col overflow-hidden", big ? "p-6" : "p-4", className)}
    >
      <div className={cn("flex items-center justify-center", big ? "h-24" : "h-16")}>
        {sponsor.logo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={sponsor.logo}
            alt={sponsor.name}
            className="max-h-full max-w-[70%] object-contain opacity-70 grayscale transition-all duration-500 group-hover:opacity-100 group-hover:grayscale-0"
          />
        ) : (
          <span
            className={cn(
              "font-display font-extrabold tracking-tight text-[var(--text-muted)] transition-colors group-hover:text-ax-blue",
              big ? "text-2xl" : "text-lg",
            )}
          >
            {sponsor.name}
          </span>
        )}
      </div>

      <div className="mt-3 text-center">
        <Chip className="mx-auto">{tier.label}</Chip>
        {sponsor.description && big && (
          <p className="mt-3 text-sm text-[var(--text-muted)]">{sponsor.description}</p>
        )}
      </div>

      {sponsor.offerCode && (
        <div className="mt-4 rounded-xl border border-dashed border-ax-yellow-600/40 bg-ax-yellow-50 p-3 text-center dark:bg-ax-ink-700">
          {signedIn ? (
            <>
              <p className="text-xs text-[var(--text-muted)]">{sponsor.offerDescription}</p>
              <p className="mt-1.5 font-display text-sm font-bold tracking-wider">
                {sponsor.offerCode}
              </p>
            </>
          ) : (
            <p className="flex items-center justify-center gap-1.5 text-xs text-[var(--text-muted)]">
              <Lock className="size-3" />
              Members-only offer
            </p>
          )}
        </div>
      )}
    </Card>
  );
}

/* ── Leaderboard row ───────────────────────────────────────── */

export type LeaderRowData = LeaderVM;
