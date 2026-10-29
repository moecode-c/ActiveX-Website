"use client";

import * as React from "react";
import { AlertTriangle, Database } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * The standing anchor for every admin module: numbered kicker on a rule, then
 * the title set as a poster line — the same structure the public sections and
 * PageHeader use, so the board side reads from one system.
 */
export function AdminHeader({
  index,
  kicker,
  title,
  description,
  action,
  className,
}: {
  index?: string;
  kicker?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mb-8 border-b-2 border-[var(--border)] pb-6", className)}>
      <div className="flex items-center gap-3">
        {index ? (
          /* A fill, not yellow text: #FED501 is 1.5:1 on paper. */
          <span className="ax-label bg-ax-yellow px-1.5 py-1 text-[11px] text-ax-ink">
            {index}
          </span>
        ) : (
          <span aria-hidden className="h-2 w-8 bg-ax-yellow" />
        )}
        {kicker && <span className="ax-label text-[11px] text-[var(--text-muted)]">{kicker}</span>}
        <span aria-hidden className="h-0.5 flex-1 bg-[var(--border)]" />
      </div>

      <div className="mt-4 flex flex-wrap items-end justify-between gap-5">
        <div>
          <h1 className="font-display text-4xl leading-[0.9] sm:text-5xl">{title}</h1>
          {description && (
            <p className="mt-3.5 max-w-2xl text-sm leading-relaxed text-[var(--text-muted)]">
              {description}
            </p>
          )}
        </div>
        {action && <div className="flex flex-wrap gap-3">{action}</div>}
      </div>
    </div>
  );
}

/** Shown on every admin page while MONGODB_URI is missing. */
export function DemoBanner({ hasDb }: { hasDb: boolean }) {
  if (hasDb) return null;
  return (
    <div className="mb-6 flex items-start gap-3 border-2 border-[var(--border)] bg-ax-yellow-50 p-4 shadow-[3px_3px_0_0_var(--edge)] dark:bg-ax-ink-700">
      <span className="flex size-8 shrink-0 items-center justify-center border-2 border-[var(--border)] bg-ax-yellow text-ax-ink">
        <Database className="size-4" />
      </span>
      <div className="text-sm">
        <p className="ax-label text-[11px]">Preview data</p>
        <p className="mt-1.5 text-[var(--text-muted)]">
          No database is connected, so these numbers are samples and saving is disabled. Add{" "}
          <code className="bg-[var(--bg-subtle)] px-1 py-0.5 text-xs">MONGODB_URI</code> to{" "}
          <code className="bg-[var(--bg-subtle)] px-1 py-0.5 text-xs">.env.local</code> and run{" "}
          <code className="bg-[var(--bg-subtle)] px-1 py-0.5 text-xs">npm run seed</code> to go
          live.
        </p>
      </div>
    </div>
  );
}

export function DangerNote({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2.5 border-2 border-[var(--border)] bg-amber-50 p-3.5 text-sm text-amber-900 dark:bg-amber-950/30 dark:text-amber-100">
      <AlertTriangle className="mt-0.5 size-4 shrink-0" />
      <span>{children}</span>
    </div>
  );
}
