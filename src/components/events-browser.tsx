"use client";

import * as React from "react";
import { CalendarX2, Search } from "lucide-react";
import { EventCard } from "@/components/cards";
import { EmptyState, Input, Tabs } from "@/components/ui";
import { Stagger, StaggerItem } from "@/components/motion";
import { EVENT_TYPES } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { EventVM } from "@/lib/types";

export function EventsBrowser({ events }: { events: EventVM[] }) {
  const [when, setWhen] = React.useState("upcoming");
  const [type, setType] = React.useState("all");
  const [q, setQ] = React.useState("");

  const now = Date.now();

  const counts = React.useMemo(
    () => ({
      upcoming: events.filter((e) => new Date(e.startsAt).getTime() >= now).length,
      past: events.filter((e) => new Date(e.startsAt).getTime() < now).length,
      all: events.length,
    }),
    [events, now],
  );

  const filtered = React.useMemo(() => {
    const term = q.trim().toLowerCase();
    return events
      .filter((e) => {
        const ts = new Date(e.startsAt).getTime();
        if (when === "upcoming" && ts < now) return false;
        if (when === "past" && ts >= now) return false;
        if (type !== "all" && e.type !== type) return false;
        if (term) {
          const haystack = `${e.title} ${e.venue ?? ""} ${(e.tags ?? []).join(" ")}`.toLowerCase();
          if (!haystack.includes(term)) return false;
        }
        return true;
      })
      .sort((a, b) =>
        when === "past"
          ? new Date(b.startsAt).getTime() - new Date(a.startsAt).getTime()
          : new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime(),
      );
  }, [events, when, type, q, now]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <Tabs
          tabs={[
            { key: "upcoming", label: "Upcoming", count: counts.upcoming },
            { key: "past", label: "Past", count: counts.past },
            { key: "all", label: "All", count: counts.all },
          ]}
          active={when}
          onChange={setWhen}
          className="lg:w-auto"
        />

        <div className="relative lg:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search events, venues, tags…"
            className="pl-9"
            aria-label="Search events"
          />
        </div>
      </div>

      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
        <button
          onClick={() => setType("all")}
          className={cn(
            "ax-label shrink-0 border-2 px-3 py-2 text-[10px] transition-all active:translate-y-0.5",
            type === "all"
              ? "border-ax-ink bg-ax-ink text-ax-paper shadow-[3px_3px_0_0_var(--edge)]"
              : "border-[var(--border-soft)] text-[var(--text-muted)] hover:border-[var(--border)] hover:text-[var(--text)]",
          )}
        >
          All types
        </button>
        {EVENT_TYPES.map((t) => (
          <button
            key={t.key}
            onClick={() => setType(t.key)}
            className={cn(
              "ax-label shrink-0 border-2 px-3 py-2 text-[10px] transition-all active:translate-y-0.5",
              type === t.key
                ? "text-white shadow-[3px_3px_0_0_var(--edge)]"
                : "border-[var(--border-soft)] text-[var(--text-muted)] hover:border-[var(--border)] hover:text-[var(--text)]",
            )}
            style={type === t.key ? { background: t.color, borderColor: t.color } : undefined}
          >
            {t.label}
          </button>
        ))}
      </div>

      {filtered.length ? (
        <Stagger className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((e) => (
            <StaggerItem key={e._id}>
              <EventCard event={e} />
            </StaggerItem>
          ))}
        </Stagger>
      ) : (
        <EmptyState
          icon={<CalendarX2 className="size-6" />}
          title="Nothing matches that"
          description="Try a different type or clear the search."
        />
      )}
    </div>
  );
}
