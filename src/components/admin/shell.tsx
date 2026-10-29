"use client";

import * as React from "react";
import { AlertTriangle, Database } from "lucide-react";
import { Card } from "@/components/ui";
import { cn } from "@/lib/utils";

export function AdminHeader({
  title,
  description,
  action,
  className,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mb-7 flex flex-wrap items-start justify-between gap-4", className)}>
      <div>
        <h1 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">{title}</h1>
        {description && (
          <p className="mt-1.5 max-w-2xl text-sm text-[var(--text-muted)]">{description}</p>
        )}
      </div>
      {action && <div className="flex flex-wrap gap-2">{action}</div>}
    </div>
  );
}

/** Shown on every admin page while MONGODB_URI is missing. */
export function DemoBanner({ hasDb }: { hasDb: boolean }) {
  if (hasDb) return null;
  return (
    <Card className="mb-6 flex items-start gap-3 border-ax-yellow-600/40 bg-ax-yellow-50 p-4 dark:bg-ax-ink-700">
      <Database className="mt-0.5 size-4 shrink-0 text-ax-yellow-600" />
      <div className="text-sm">
        <p className="font-semibold">Preview data</p>
        <p className="mt-0.5 text-[var(--text-muted)]">
          No database is connected, so these numbers are samples and saving is disabled. Add{" "}
          <code className="rounded bg-[var(--bg-subtle)] px-1 py-0.5 text-xs">MONGODB_URI</code> to{" "}
          <code className="rounded bg-[var(--bg-subtle)] px-1 py-0.5 text-xs">.env.local</code> and
          run <code className="rounded bg-[var(--bg-subtle)] px-1 py-0.5 text-xs">npm run seed</code>{" "}
          to go live.
        </p>
      </div>
    </Card>
  );
}

export function DangerNote({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2.5 rounded-xl border border-amber-400/40 bg-amber-50 p-3.5 text-sm text-amber-900 dark:bg-amber-950/30 dark:text-amber-100">
      <AlertTriangle className="mt-0.5 size-4 shrink-0" />
      <span>{children}</span>
    </div>
  );
}
