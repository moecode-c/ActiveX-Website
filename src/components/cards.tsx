"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowUpRight, Lock, MapPin, Users } from "lucide-react";
import { Card, Progress } from "@/components/ui";
import { LucideIcon } from "@/components/lucide-icon";
import { cn, deepColor, formatTime, readableColor } from "@/lib/utils";
import { EVENT_TYPES, RARITY_COLOR, SPONSOR_TIERS } from "@/lib/constants";
import type { BadgeVM, EventVM, LeaderVM, SponsorVM } from "@/lib/types";

export type EventCardData = EventVM;
export type BadgeCardData = BadgeVM;
export type SponsorCardData = SponsorVM;
export type LeaderRowData = LeaderVM;

/* ── Event card ────────────────────────────────────────────── */

/**
 * Reads like a fixture listing: the date is the loudest thing on the card,
 * the discipline sits in a coloured bar, and the whole block lifts on hover.
 */
export function EventCard({ event, className }: { event: EventCardData; className?: string }) {
  const meta = EVENT_TYPES.find((t) => t.key === event.type) ?? EVENT_TYPES[0];
  const date = new Date(event.startsAt);
  const full = Boolean(event.capacity && (event.registeredCount ?? 0) >= event.capacity);
  const past = date.getTime() < Date.now();
  const spots = (event.capacity ?? 0) - (event.registeredCount ?? 0);

  return (
    <Link href={`/events/${event.slug}`} className={cn("group block h-full", className)}>
      <Card interactive className="flex h-full flex-col">
        {/* discipline bar */}
        <div
          className="flex items-center justify-between px-4 py-2"
          style={{ background: deepColor(meta.color) }}
        >
          <span className="ax-label text-[10px] text-white">{meta.label}</span>
          {Boolean(event.xpValue) && (
            <span className="ax-label bg-ax-ink px-1.5 py-0.5 text-[10px] text-ax-yellow">
              +{event.xpValue} XP
            </span>
          )}
        </div>

        <div className="flex flex-1 gap-4 p-4">
          {/* date block */}
          <div className="shrink-0 border-r-2 border-[var(--border)] pr-4 text-center">
            <p className="ax-figure text-4xl leading-none">{date.getDate()}</p>
            <p className="ax-label mt-1.5 text-[10px] text-[var(--text-muted)]">
              {date.toLocaleDateString("en-GB", { month: "short" })}
            </p>
            <p className="ax-label mt-2 text-[10px] text-ax-blue dark:text-ax-blue-300">{formatTime(event.startsAt)}</p>
          </div>

          <div className="flex min-w-0 flex-1 flex-col">
            <h3 className="font-display text-xl leading-[0.95] transition-colors group-hover:text-ax-blue dark:group-hover:text-ax-blue-300">
              {event.title}
            </h3>

            {event.venue && (
              <p className="mt-2 flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                <MapPin className="size-3.5 shrink-0" />
                <span className="truncate">{event.venue}</span>
              </p>
            )}

            <div className="mt-auto pt-4">
              {Boolean(event.capacity) ? (
                <>
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="ax-label flex items-center gap-1 text-[10px] text-[var(--text-muted)]">
                      <Users className="size-3" />
                      {event.registeredCount ?? 0}/{event.capacity}
                    </span>
                    <span
                      className={cn(
                        "ax-label text-[10px]",
                        full ? "text-rose-600" : "text-emerald-700 dark:text-emerald-400",
                      )}
                    >
                      {full ? "Waitlist" : `${spots} left`}
                    </span>
                  </div>
                  <Progress
                    label="Spots taken"
                    value={((event.registeredCount ?? 0) / (event.capacity || 1)) * 100}
                    segments={10}
                    height={6}
                  />
                </>
              ) : (
                <span className="ax-label text-[10px] text-[var(--text-muted)]">Open entry</span>
              )}
            </div>
          </div>

          <ArrowUpRight className="size-4 shrink-0 text-[var(--text-muted)] transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-ax-blue dark:group-hover:text-ax-blue-300" />
        </div>

        {past && (
          <div className="ax-label border-t-2 border-[var(--border)] bg-[var(--bg-subtle)] px-4 py-1.5 text-[10px] text-[var(--text-muted)]">
            Finished
          </div>
        )}
      </Card>
    </Link>
  );
}

/* ── Badge card ────────────────────────────────────────────── */

export function BadgeCard({
  badge,
  locked,
  className,
}: {
  badge: BadgeCardData;
  locked?: boolean;
  className?: string;
}) {
  const color = RARITY_COLOR[badge.rarity] ?? "#9AA3B8";
  const isLocked = locked ?? !badge.earned;

  return (
    <div
      className={cn(
        "group relative h-full overflow-hidden border-2 border-[var(--border)] bg-[var(--bg-elevated)] p-4 text-center",
        "transition-all duration-200",
        // Locked reads as a dashed outline, not a fade: opacity took the
        // name and description below readable contrast.
        isLocked
          ? "border-dashed"
          : "hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[5px_5px_0_0_var(--edge)]",
        className,
      )}
    >
      {badge.rarity === "legendary" && !isLocked && (
        <span aria-hidden className="ax-holo pointer-events-none absolute inset-0 opacity-[0.12]" />
      )}

      {/* rarity rule */}
      <span aria-hidden className="absolute inset-x-0 top-0 h-1.5" style={{ background: color }} />

      <span
        className="relative mx-auto mt-2 flex size-14 items-center justify-center border-2 border-[var(--border)]"
        style={{ background: isLocked ? "transparent" : color, color: isLocked ? color : "#0B1033" }}
      >
        {isLocked ? <Lock className="size-5" /> : <LucideIcon name={badge.icon} className="size-6" />}
      </span>

      <h4 className="relative mt-3 font-display text-base leading-tight">{badge.name}</h4>
      <p className="relative mt-1.5 text-xs leading-relaxed text-[var(--text-muted)]">
        {badge.description}
      </p>

      <div className="relative mt-3 flex items-center justify-center gap-2 border-t-2 border-[var(--border)] pt-2.5">
        <span className="ax-label text-[9px]" style={{ color: readableColor(color) }}>
          {badge.rarity}
        </span>
        {typeof badge.holders === "number" && (
          <span className="ax-label text-[9px] text-[var(--text-muted)]">· {badge.holders} earned</span>
        )}
      </div>
    </div>
  );
}

/* ── Sponsor card ──────────────────────────────────────────── */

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
      className={cn("group flex h-full flex-col justify-between", big ? "p-6" : "p-4", className)}
    >
      <span className="ax-label text-[9px] text-[var(--text-muted)]">{tier.label}</span>

      <div className={cn("flex items-center justify-center", big ? "h-24" : "h-16")}>
        {sponsor.logo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={sponsor.logo}
            alt={sponsor.name}
            className="max-h-full max-w-[75%] object-contain opacity-60 grayscale transition-all duration-300 group-hover:opacity-100 group-hover:grayscale-0"
          />
        ) : (
          <span
            className={cn(
              "font-display leading-none text-[var(--text-muted)] transition-colors group-hover:text-ax-blue dark:group-hover:text-ax-blue-300",
              big ? "text-3xl" : "text-xl",
            )}
          >
            {sponsor.name}
          </span>
        )}
      </div>

      {sponsor.description && big && (
        <p className="text-center text-sm text-[var(--text-muted)]">{sponsor.description}</p>
      )}

      {sponsor.offerCode && (
        <div className="mt-4 border-2 border-dashed border-[var(--border)] p-2.5 text-center">
          {signedIn ? (
            <>
              <p className="ax-figure text-base tracking-wider">{sponsor.offerCode}</p>
              <p className="mt-1 text-[11px] text-[var(--text-muted)]">{sponsor.offerDescription}</p>
            </>
          ) : (
            <p className="ax-label flex items-center justify-center gap-1.5 text-[10px] text-[var(--text-muted)]">
              <Lock className="size-3" />
              Members only
            </p>
          )}
        </div>
      )}
    </Card>
  );
}
