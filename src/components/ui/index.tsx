"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { initials } from "@/lib/utils";

/* ── Button ────────────────────────────────────────────────── */

type ButtonVariant = "primary" | "spark" | "outline" | "ghost" | "danger" | "subtle";
type ButtonSize = "sm" | "md" | "lg";

const buttonVariants: Record<ButtonVariant, string> = {
  primary:
    "bg-ax-blue text-white hover:bg-ax-blue-600 active:bg-ax-blue-700 shadow-[0_6px_20px_-8px_rgba(32,63,215,0.8)]",
  spark:
    "bg-ax-yellow text-ax-ink hover:bg-ax-yellow-400 active:bg-ax-yellow-600 shadow-[0_6px_20px_-8px_rgba(254,213,1,0.95)] font-semibold",
  outline:
    "border border-[var(--border-strong)] bg-transparent text-[var(--text)] hover:bg-[var(--bg-subtle)]",
  ghost: "bg-transparent text-[var(--text)] hover:bg-[var(--bg-subtle)]",
  danger: "bg-rose-600 text-white hover:bg-rose-700",
  subtle: "bg-ax-blue-50 text-ax-blue-700 hover:bg-ax-blue-100 dark:bg-ax-ink-700 dark:text-ax-blue-300",
};

const buttonSizes: Record<ButtonSize, string> = {
  sm: "h-8 px-3 text-xs gap-1.5 rounded-lg",
  md: "h-10 px-4 text-sm gap-2 rounded-xl",
  lg: "h-12 px-6 text-base gap-2.5 rounded-xl",
};

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  icon?: React.ReactNode;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant = "primary", size = "md", loading, icon, children, disabled, ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={cn(
        "inline-flex items-center justify-center font-medium transition-all duration-200",
        "disabled:opacity-50 disabled:pointer-events-none",
        "active:scale-[0.97] whitespace-nowrap",
        buttonVariants[variant],
        buttonSizes[size],
        className,
      )}
      {...props}
    >
      {loading ? (
        <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
      ) : (
        icon
      )}
      {children}
    </button>
  );
});

/* ── Card ──────────────────────────────────────────────────── */

export function Card({
  className,
  interactive,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { interactive?: boolean }) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] shadow-[var(--shadow-ax)]",
        interactive &&
          "transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[var(--shadow-ax-lg)] hover:border-ax-blue-300",
        className,
      )}
      {...props}
    />
  );
}

export function CardHeader({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("p-5 pb-3", className)} {...props} />;
}

export function CardTitle({ className, ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3
      className={cn("font-display text-base font-bold tracking-tight", className)}
      {...props}
    />
  );
}

export function CardDescription({ className, ...props }: React.HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn("text-sm text-[var(--text-muted)] mt-0.5", className)} {...props} />;
}

export function CardBody({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("p-5 pt-0", className)} {...props} />;
}

export function CardFooter({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("px-5 py-3 border-t border-[var(--border)] flex items-center gap-2", className)}
      {...props}
    />
  );
}

/* ── Chip ──────────────────────────────────────────────────── */

export function Chip({
  className,
  color,
  dot,
  children,
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & { color?: string; dot?: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium",
        "border border-[var(--border)] bg-[var(--bg-subtle)] text-[var(--text)]",
        className,
      )}
      style={
        color
          ? {
              backgroundColor: `color-mix(in srgb, ${color} 14%, transparent)`,
              borderColor: `color-mix(in srgb, ${color} 35%, transparent)`,
              color: `color-mix(in srgb, ${color} 75%, var(--text))`,
            }
          : undefined
      }
      {...props}
    >
      {dot && (
        <span
          className="size-1.5 rounded-full"
          style={{ backgroundColor: color ?? "currentColor" }}
        />
      )}
      {children}
    </span>
  );
}

/* ── Form fields ───────────────────────────────────────────── */

const fieldBase =
  "w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] px-3.5 py-2.5 text-sm " +
  "placeholder:text-[var(--text-muted)] transition-all duration-200 " +
  "focus:outline-none focus:border-ax-blue focus:ring-4 focus:ring-ax-blue/12 " +
  "disabled:opacity-60 disabled:cursor-not-allowed";

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  function Input({ className, ...props }, ref) {
    return <input ref={ref} className={cn(fieldBase, className)} {...props} />;
  },
);

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(function Textarea({ className, ...props }, ref) {
  return <textarea ref={ref} className={cn(fieldBase, "min-h-24 resize-y", className)} {...props} />;
});

export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(function Select({ className, children, ...props }, ref) {
  return (
    <select ref={ref} className={cn(fieldBase, "cursor-pointer pr-9", className)} {...props}>
      {children}
    </select>
  );
});

export function Label({
  className,
  required,
  children,
  ...props
}: React.LabelHTMLAttributes<HTMLLabelElement> & { required?: boolean }) {
  return (
    <label className={cn("block text-sm font-medium mb-1.5", className)} {...props}>
      {children}
      {required && <span className="text-rose-500 ml-0.5">*</span>}
    </label>
  );
}

export function Field({
  label,
  required,
  hint,
  error,
  children,
  className,
}: {
  label?: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mb-4", className)}>
      {label && <Label required={required}>{label}</Label>}
      {children}
      {hint && !error && <p className="mt-1.5 text-xs text-[var(--text-muted)]">{hint}</p>}
      {error && <p className="mt-1.5 text-xs text-rose-500">{error}</p>}
    </div>
  );
}

export function Checkbox({
  label,
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { label?: React.ReactNode }) {
  return (
    <label className={cn("flex items-start gap-2.5 cursor-pointer select-none group", className)}>
      <input
        type="checkbox"
        className="mt-0.5 size-4 shrink-0 rounded border-[var(--border-strong)] text-ax-blue
                   focus:ring-2 focus:ring-ax-blue/30 cursor-pointer accent-ax-blue"
        {...props}
      />
      {label && <span className="text-sm leading-snug">{label}</span>}
    </label>
  );
}

/** Pill-style multi-select. */
export function PillSelect({
  options,
  value,
  onChange,
  multiple = true,
  className,
}: {
  options: readonly string[];
  value: string[];
  onChange: (next: string[]) => void;
  multiple?: boolean;
  className?: string;
}) {
  const toggle = (opt: string) => {
    if (!multiple) return onChange(value[0] === opt ? [] : [opt]);
    onChange(value.includes(opt) ? value.filter((v) => v !== opt) : [...value, opt]);
  };
  return (
    <div className={cn("flex flex-wrap gap-2", className)}>
      {options.map((opt) => {
        const active = value.includes(opt);
        return (
          <button
            key={opt}
            type="button"
            onClick={() => toggle(opt)}
            aria-pressed={active}
            className={cn(
              "rounded-full border px-3.5 py-1.5 text-sm transition-all duration-200 active:scale-95",
              active
                ? "border-ax-blue bg-ax-blue text-white shadow-[0_4px_14px_-6px_rgba(32,63,215,0.9)]"
                : "border-[var(--border-strong)] bg-[var(--bg)] hover:border-ax-blue-300 hover:bg-ax-blue-50 dark:hover:bg-ax-ink-700",
            )}
          >
            {opt}
          </button>
        );
      })}
    </div>
  );
}

/* ── Avatar ────────────────────────────────────────────────── */

export function Avatar({
  name,
  src,
  size = 40,
  ring,
  className,
}: {
  name: string;
  src?: string | null;
  size?: number;
  ring?: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full",
        "bg-ax-blue text-white font-semibold font-display select-none",
        className,
      )}
      style={{
        width: size,
        height: size,
        fontSize: size * 0.38,
        boxShadow: ring ? `0 0 0 2.5px var(--bg), 0 0 0 5px ${ring}` : undefined,
      }}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={name} className="size-full object-cover" />
      ) : (
        initials(name)
      )}
    </span>
  );
}

/* ── Skeleton & empty ──────────────────────────────────────── */

export function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("ax-skeleton rounded-lg", className)} {...props} />;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center py-14 px-6 text-center", className)}>
      {icon && (
        <div className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-ax-blue-50 text-ax-blue dark:bg-ax-ink-700 dark:text-ax-blue-300">
          {icon}
        </div>
      )}
      <h3 className="font-display text-base font-bold">{title}</h3>
      {description && (
        <p className="mt-1.5 max-w-sm text-sm text-[var(--text-muted)]">{description}</p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/* ── Progress ──────────────────────────────────────────────── */

export function Progress({
  value,
  className,
  barClassName,
  height = 8,
}: {
  value: number;
  className?: string;
  barClassName?: string;
  height?: number;
}) {
  return (
    <div
      className={cn("w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]", className)}
      style={{ height }}
      role="progressbar"
      aria-valuenow={Math.round(value)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={cn(
          "h-full rounded-full bg-gradient-to-r from-ax-blue to-ax-yellow transition-[width] duration-700 ease-out",
          barClassName,
        )}
        style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
      />
    </div>
  );
}

/* ── Stat tile ─────────────────────────────────────────────── */

export function Stat({
  label,
  value,
  sub,
  icon,
  accent,
  className,
}: {
  label: string;
  value: React.ReactNode;
  sub?: React.ReactNode;
  icon?: React.ReactNode;
  accent?: string;
  className?: string;
}) {
  return (
    <Card className={cn("p-4", className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
            {label}
          </p>
          <p className="mt-1.5 font-display text-2xl font-bold tabular-nums">{value}</p>
          {sub && <p className="mt-0.5 text-xs text-[var(--text-muted)]">{sub}</p>}
        </div>
        {icon && (
          <span
            className="flex size-9 shrink-0 items-center justify-center rounded-xl"
            style={{
              backgroundColor: `color-mix(in srgb, ${accent ?? "#203FD7"} 12%, transparent)`,
              color: accent ?? "#203FD7",
            }}
          >
            {icon}
          </span>
        )}
      </div>
    </Card>
  );
}

/* ── Divider ───────────────────────────────────────────────── */

export function Divider({ label, className }: { label?: string; className?: string }) {
  if (!label) return <hr className={cn("border-t border-[var(--border)]", className)} />;
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <hr className="flex-1 border-t border-[var(--border)]" />
      <span className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
        {label}
      </span>
      <hr className="flex-1 border-t border-[var(--border)]" />
    </div>
  );
}

/* ── Tabs ──────────────────────────────────────────────────── */

export function Tabs({
  tabs,
  active,
  onChange,
  className,
}: {
  tabs: { key: string; label: string; count?: number }[];
  active: string;
  onChange: (key: string) => void;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "no-scrollbar flex gap-1 overflow-x-auto rounded-xl bg-[var(--bg-subtle)] p-1",
        className,
      )}
      role="tablist"
    >
      {tabs.map((t) => (
        <button
          key={t.key}
          role="tab"
          aria-selected={active === t.key}
          onClick={() => onChange(t.key)}
          className={cn(
            "relative flex shrink-0 items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-sm font-medium transition-all",
            active === t.key
              ? "bg-[var(--bg-elevated)] text-[var(--text)] shadow-sm"
              : "text-[var(--text-muted)] hover:text-[var(--text)]",
          )}
        >
          {t.label}
          {typeof t.count === "number" && (
            <span
              className={cn(
                "rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums",
                active === t.key ? "bg-ax-blue text-white" : "bg-[var(--border)]",
              )}
            >
              {t.count}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}

/* ── Table shells ──────────────────────────────────────────── */

export function TableWrap({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "overflow-x-auto rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)]",
        className,
      )}
      {...props}
    />
  );
}

export function Th({ className, ...props }: React.ThHTMLAttributes<HTMLTableCellElement>) {
  return (
    <th
      className={cn(
        "whitespace-nowrap px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]",
        className,
      )}
      {...props}
    />
  );
}

export function Td({ className, ...props }: React.TdHTMLAttributes<HTMLTableCellElement>) {
  return <td className={cn("px-4 py-3 text-sm align-middle", className)} {...props} />;
}
