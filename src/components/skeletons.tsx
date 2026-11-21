import { cn } from "@/lib/utils";

/* ──────────────────────────────────────────────────────────────
   Skeletons shaped like the pages they stand in for.

   A grey box that matches nothing just tells you something is
   missing; one that matches the real layout tells you what is
   coming and stops the page jumping when it lands.
   ────────────────────────────────────────────────────────────── */

/**
 * `data-skel` is how the route cover knows a page is still a fallback: it
 * holds the shutters closed while any of these are on screen, so a
 * navigation shows one loading state instead of two in a row.
 */
export function Skel({
  className,
  striped,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { striped?: boolean }) {
  return (
    <div
      data-skel
      className={cn(striped ? "ax-skeleton-striped" : "ax-skeleton", className)}
      {...props}
    />
  );
}

/** A run of text lines, last one short like a real paragraph. */
export function SkelLines({
  lines = 3,
  className,
  width = "100%",
}: {
  lines?: number;
  className?: string;
  width?: string;
}) {
  return (
    <div className={cn("space-y-2.5", className)} style={{ maxWidth: width }}>
      {Array.from({ length: lines }, (_, i) => (
        <Skel key={i} className="h-3.5" style={{ width: i === lines - 1 ? "60%" : "100%" }} />
      ))}
    </div>
  );
}

/* ── Page header ───────────────────────────────────────────── */

export function PageHeaderSkeleton({ lines = 2 }: { lines?: number }) {
  return (
    <div className="border-b-2 border-[var(--border)] py-12 sm:py-16">
      <div className="mb-5 flex items-center gap-3">
        <span className="h-2 w-8 bg-ax-yellow/40" />
        <Skel className="h-3 w-28" />
        <span className="h-0.5 flex-1 bg-[var(--border)]" />
      </div>
      <Skel striped className="h-14 w-[min(26rem,80%)] sm:h-20" />
      <SkelLines lines={lines} className="mt-6" width="32rem" />
    </div>
  );
}

/* ── Building blocks ───────────────────────────────────────── */

export function StatRowSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {Array.from({ length: count }, (_, i) => (
        <div
          key={i}
          className="relative border-2 border-[var(--border)] bg-[var(--bg-elevated)] p-4"
        >
          <span className="absolute inset-y-0 left-0 w-1.5 bg-[var(--border-soft)]" />
          <div className="pl-3">
            <Skel className="h-2.5 w-20" />
            <Skel className="mt-3 h-8 w-24" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function EventCardSkeleton() {
  return (
    <div className="flex h-full flex-col border-2 border-[var(--border)] bg-[var(--bg-elevated)]">
      <div className="flex items-center justify-between bg-[var(--border-soft)] px-4 py-2">
        <Skel className="h-2.5 w-16 opacity-60" />
        <Skel className="h-2.5 w-12 opacity-60" />
      </div>
      <div className="flex flex-1 gap-4 p-4">
        <div className="shrink-0 border-r-2 border-[var(--border)] pr-4">
          <Skel className="h-9 w-10" />
          <Skel className="mt-2 h-2.5 w-8" />
          <Skel className="mt-2 h-2.5 w-9" />
        </div>
        <div className="flex min-w-0 flex-1 flex-col">
          <Skel className="h-5 w-full" />
          <Skel className="mt-2 h-5 w-2/3" />
          <Skel className="mt-3 h-3 w-1/2" />
          <div className="mt-auto pt-4">
            <div className="mb-1.5 flex justify-between">
              <Skel className="h-2.5 w-12" />
              <Skel className="h-2.5 w-14" />
            </div>
            <div className="flex gap-1">
              {Array.from({ length: 10 }, (_, i) => (
                <Skel key={i} className="h-1.5 flex-1" />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function EventsGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }, (_, i) => (
        <EventCardSkeleton key={i} />
      ))}
    </div>
  );
}

export function TableSkeleton({
  rows = 8,
  columns = 5,
}: {
  rows?: number;
  columns?: number;
}) {
  return (
    <div className="border-2 border-[var(--border)] bg-[var(--bg-elevated)]">
      <div className="flex gap-4 border-b-2 border-[var(--border)] bg-[var(--bg-subtle)] px-4 py-3">
        {Array.from({ length: columns }, (_, i) => (
          <Skel key={i} className={cn("h-2.5", i === 1 ? "flex-[2]" : "flex-1")} />
        ))}
      </div>
      {Array.from({ length: rows }, (_, r) => (
        <div
          key={r}
          className="flex items-center gap-4 border-b-2 border-[var(--border)] px-4 py-3.5 last:border-b-0"
        >
          {Array.from({ length: columns }, (_, c) => (
            <div key={c} className={cn(c === 1 ? "flex-[2]" : "flex-1")}>
              {c === 1 ? (
                <div className="flex items-center gap-3">
                  <Skel className="size-9 shrink-0" />
                  <Skel className="h-3.5 flex-1" />
                </div>
              ) : (
                <Skel className="h-3.5" style={{ width: c === 0 ? "2rem" : "70%" }} />
              )}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

export function BadgeGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
      {Array.from({ length: count }, (_, i) => (
        <div
          key={i}
          className="relative border-2 border-[var(--border)] bg-[var(--bg-elevated)] p-4 text-center"
        >
          <span className="absolute inset-x-0 top-0 h-1.5 bg-[var(--border-soft)]" />
          <Skel className="mx-auto mt-2 size-14" />
          <Skel className="mx-auto mt-3 h-4 w-20" />
          <SkelLines lines={2} className="mt-2.5" />
          <Skel className="mx-auto mt-3 h-2.5 w-16" />
        </div>
      ))}
    </div>
  );
}

export function CardGridSkeleton({
  count = 6,
  height = "h-52",
  columns = "sm:grid-cols-2 lg:grid-cols-3",
}: {
  count?: number;
  height?: string;
  columns?: string;
}) {
  return (
    <div className={cn("grid gap-5", columns)}>
      {Array.from({ length: count }, (_, i) => (
        <div
          key={i}
          className={cn("border-2 border-[var(--border)] bg-[var(--bg-elevated)] p-5", height)}
        >
          <Skel className="h-2.5 w-20" />
          <Skel className="mt-4 h-6 w-3/4" />
          <SkelLines lines={2} className="mt-3" />
          <Skel className="mt-auto h-9 w-full" />
        </div>
      ))}
    </div>
  );
}

/* ── Dark slab, for the hero-style panels ──────────────────── */

export function SlabSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("relative overflow-hidden bg-ax-ink p-8 sm:p-12", className)}>
      <div aria-hidden className="ax-stripes-diagonal absolute inset-0 text-white/[0.05]" />
      <div className="relative">
        <div className="flex items-center gap-3">
          <span className="h-2 w-8 bg-ax-yellow/50" />
          <div className="h-3 w-24 bg-white/15" />
        </div>
        <div className="mt-5 h-12 w-[min(28rem,85%)] bg-white/10 sm:h-16" />
        <div className="mt-5 h-3.5 w-[min(22rem,70%)] bg-white/[0.07]" />
        <div className="mt-2.5 h-3.5 w-[min(16rem,55%)] bg-white/[0.07]" />
      </div>
    </div>
  );
}

/* ── Whole-page compositions ───────────────────────────────── */

export function ListPageSkeleton({
  children,
  headerLines = 2,
}: {
  children: React.ReactNode;
  headerLines?: number;
}) {
  return (
    <div className="mx-auto max-w-7xl px-4 pb-20 sm:px-6">
      <PageHeaderSkeleton lines={headerLines} />
      <div className="mt-10">{children}</div>
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      {/* hero strip */}
      <div className="relative overflow-hidden border-2 border-[var(--border)] bg-ax-ink p-6 sm:p-8">
        <div aria-hidden className="ax-stripes-diagonal absolute inset-0 text-white/[0.05]" />
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center">
          <div className="size-28 shrink-0 rounded-full bg-white/10" />
          <div className="flex-1">
            <div className="h-3 w-24 bg-white/15" />
            <div className="mt-3 h-8 w-56 bg-white/10" />
            <div className="mt-4 h-2 w-full max-w-md bg-white/10" />
          </div>
          <div className="flex gap-3">
            <div className="size-20 bg-white/10" />
            <div className="size-20 bg-white/10" />
          </div>
        </div>
      </div>

      <StatRowSkeleton />

      <div className="grid gap-6 lg:grid-cols-3">
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} className="border-2 border-[var(--border)] bg-[var(--bg-elevated)] p-5">
            <Skel className="h-4 w-28" />
            <SkelLines lines={4} className="mt-5" />
            <Skel className="mt-6 h-10 w-full" />
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="border-2 border-[var(--border)] bg-[var(--bg-elevated)] p-5 lg:col-span-2">
          <Skel className="h-4 w-36" />
          <SkelLines lines={5} className="mt-5" />
        </div>
        <div className="border-2 border-[var(--border)] bg-[var(--bg-elevated)] p-5">
          <Skel className="h-4 w-28" />
          <SkelLines lines={5} className="mt-5" />
        </div>
      </div>
    </div>
  );
}

export function AdminSkeleton({
  stats = 5,
  children,
}: {
  stats?: number;
  children?: React.ReactNode;
}) {
  return (
    <>
      <div className="mb-7">
        <Skel striped className="h-9 w-64" />
        <SkelLines lines={1} className="mt-3" width="34rem" />
      </div>
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {Array.from({ length: stats }, (_, i) => (
          <div
            key={i}
            className="relative border-2 border-[var(--border)] bg-[var(--bg-elevated)] p-4"
          >
            <span className="absolute inset-y-0 left-0 w-1.5 bg-[var(--border-soft)]" />
            <div className="pl-3">
              <Skel className="h-2.5 w-16" />
              <Skel className="mt-3 h-7 w-14" />
            </div>
          </div>
        ))}
      </div>
      {children ?? <TableSkeleton rows={8} />}
    </>
  );
}
