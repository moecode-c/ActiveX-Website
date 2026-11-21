"use client";

import * as React from "react";
import { cn, initials, readableColor } from "@/lib/utils";

/* ──────────────────────────────────────────────────────────────
   The shape language comes from the logo: hard edges, a corner cut
   at the bolt's angle, hard offset shadows like a printed sticker,
   and condensed uppercase furniture.
   ────────────────────────────────────────────────────────────── */

/* ── Button ────────────────────────────────────────────────── */

type ButtonVariant = "primary" | "spark" | "outline" | "ghost" | "danger" | "subtle";
type ButtonSize = "sm" | "md" | "lg";

const buttonVariants: Record<ButtonVariant, string> = {
  primary: "bg-ax-ink text-ax-paper hover:bg-ax-blue",
  spark: "bg-ax-yellow text-ax-ink hover:bg-ax-yellow-400",
  outline:
    "bg-transparent text-[var(--text)] border-2 border-[var(--text)] hover:bg-[var(--text)] hover:text-[var(--bg)]",
  ghost: "bg-transparent text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--bg-subtle)]",
  danger: "bg-rose-600 text-white hover:bg-rose-700",
  subtle: "bg-ax-blue text-white hover:bg-ax-blue-600",
};

const buttonSizes: Record<ButtonSize, string> = {
  sm: "h-8 px-3 text-xs gap-1.5",
  md: "h-11 px-5 text-sm gap-2",
  lg: "h-14 px-8 text-base gap-2.5",
};

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  icon?: React.ReactNode;
  /** Ghost buttons read better flat; everything else gets the sticker edge. */
  flat?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant = "primary", size = "md", loading, icon, children, disabled, flat, ...props },
  ref,
) {
  /*
   * The offset edge is a drop-shadow, and drop-shadow traces the element's
   * alpha. On a see-through button that alpha is only the border and the
   * glyphs, so instead of silhouetting the block it ghosts a second copy of
   * both. Transparent variants therefore sit flat; they keep the cut corner.
   */
  const seeThrough = variant === "ghost" || variant === "outline";
  const raised = !flat && !seeThrough;

  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={cn(
        "group/btn relative inline-flex items-center justify-center whitespace-nowrap",
        "font-condensed font-bold uppercase tracking-[0.1em]",
        "transition-all duration-150",
        "disabled:pointer-events-none disabled:opacity-45",
        raised && "ax-cut-sm ax-cut-shadow hover:-translate-y-0.5 active:translate-y-0.5",
        raised && "hover:[filter:drop-shadow(5px_5px_0_var(--edge))] active:[filter:drop-shadow(1px_1px_0_var(--edge))]",
        variant === "outline" && "ax-cut-sm",
        buttonVariants[variant],
        buttonSizes[size],
        className,
      )}
      {...props}
    >
      {loading ? (
        <span className="size-3.5 animate-spin border-2 border-current border-t-transparent" />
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
  cut,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { interactive?: boolean; cut?: boolean }) {
  return (
    <div
      className={cn(
        "relative border-2 border-[var(--border)] bg-[var(--bg-elevated)]",
        cut && "ax-cut",
        interactive &&
          "transition-all duration-200 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[5px_5px_0_0_var(--edge)]",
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
  return <h3 className={cn("font-display text-lg", className)} {...props} />;
}

export function CardDescription({ className, ...props }: React.HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn("mt-1 text-sm text-[var(--text-muted)]", className)} {...props} />;
}

export function CardBody({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("p-5 pt-0", className)} {...props} />;
}

export function CardFooter({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("flex items-center gap-2 border-t-2 border-[var(--border)] px-5 py-3", className)}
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
        "ax-label inline-flex items-center gap-1.5 border-2 px-2 py-1 text-[10px]",
        "border-[var(--border)] bg-transparent text-[var(--text)]",
        className,
      )}
      style={
        color
          ? {
              borderColor: color,
              color: readableColor(color),
              backgroundColor: `color-mix(in srgb, ${color} 10%, transparent)`,
            }
          : undefined
      }
      {...props}
    >
      {dot && <span className="size-1.5" style={{ backgroundColor: color ?? "currentColor" }} />}
      {children}
    </span>
  );
}

/* ── Form fields ───────────────────────────────────────────── */

const fieldBase =
  "w-full border-2 border-[var(--border)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-sm " +
  "placeholder:text-[var(--text-muted)] transition-shadow duration-150 " +
  "focus:outline-none focus:shadow-[3px_3px_0_0_var(--color-ax-yellow)] " +
  "disabled:opacity-50 disabled:cursor-not-allowed";

/*
 * A <Field> names the control inside it. The label is linked by
 * aria-labelledby rather than htmlFor, because some fields hold more than one
 * control (a date and a time, say) and an id can only belong to one of them.
 */
interface FieldIds {
  labelId?: string;
  describedById?: string;
  required?: boolean;
  invalid?: boolean;
}

const FieldContext = React.createContext<FieldIds | null>(null);

function useFieldProps<T extends React.AriaAttributes>(props: T): T {
  const field = React.useContext(FieldContext);
  if (!field) return props;
  const named = props["aria-label"] !== undefined || props["aria-labelledby"] !== undefined;
  return {
    ...props,
    "aria-labelledby": named ? props["aria-labelledby"] : field.labelId,
    "aria-describedby": props["aria-describedby"] ?? field.describedById,
    "aria-required": props["aria-required"] ?? (field.required || undefined),
    "aria-invalid": props["aria-invalid"] ?? (field.invalid || undefined),
  };
}

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  function Input({ className, ...props }, ref) {
    const aria = useFieldProps(props);
    return <input ref={ref} className={cn(fieldBase, className)} {...aria} />;
  },
);

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(function Textarea({ className, ...props }, ref) {
  const aria = useFieldProps(props);
  return <textarea ref={ref} className={cn(fieldBase, "min-h-24 resize-y", className)} {...aria} />;
});

export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(function Select({ className, children, ...props }, ref) {
  const aria = useFieldProps(props);
  return (
    <select ref={ref} className={cn(fieldBase, "cursor-pointer pr-9", className)} {...aria}>
      {children}
    </select>
  );
});


export function Label({
  className,
  required,
  optional,
  children,
  ...props
}: React.LabelHTMLAttributes<HTMLLabelElement> & {
  required?: boolean;
  optional?: boolean;
}) {
  return (
    <label className={cn("ax-label mb-2 block text-[11px] text-[var(--text)]", className)} {...props}>
      {children}
      {required ? (
        <span className="ml-1.5 text-ax-blue dark:text-ax-blue-300">Required</span>
      ) : optional ? (
        <span className="ml-1.5 font-normal text-[var(--text-muted)]">Optional</span>
      ) : null}
    </label>
  );
}

/**
 * Every labelled field says whether it is required or optional.
 *
 * It used to say so only when required, which meant a field nobody had got
 * round to marking looked exactly like a field that genuinely did not need
 * filling in — so the absence of a mark told you nothing. Optional is now the
 * default and is stated out loud; pass `optional={false}` for the handful of
 * controls where neither word applies, such as a toggle that always has a
 * value either way.
 */
export function Field({
  label,
  required,
  optional,
  hint,
  error,
  children,
  className,
}: {
  label?: string;
  required?: boolean;
  optional?: boolean;
  hint?: string;
  error?: string;
  children: React.ReactNode;
  className?: string;
}) {
  const id = React.useId();
  const labelId = label ? `${id}-label` : undefined;
  const note = error ?? hint;
  const describedById = note ? `${id}-note` : undefined;
  const ids = React.useMemo(
    () => ({ labelId, describedById, required, invalid: Boolean(error) }),
    [labelId, describedById, required, error],
  );

  return (
    <div className={cn("mb-5", className)}>
      {label && (
        <Label id={labelId} required={required} optional={optional ?? !required}>
          {label}
        </Label>
      )}
      <FieldContext.Provider value={ids}>{children}</FieldContext.Provider>
      {hint && !error && (
        <p id={describedById} className="mt-1.5 text-xs text-[var(--text-muted)]">
          {hint}
        </p>
      )}
      {error && (
        <p id={describedById} className="mt-1.5 text-xs font-semibold text-rose-600">
          {error}
        </p>
      )}
    </div>
  );
}

export function Checkbox({
  label,
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { label?: React.ReactNode }) {
  return (
    <label className={cn("group flex cursor-pointer select-none items-start gap-3", className)}>
      <input
        type="checkbox"
        className="mt-0.5 size-5 shrink-0 cursor-pointer appearance-none border-2 border-[var(--border)]
                   bg-[var(--bg-elevated)] transition-colors
                   checked:border-ax-ink checked:bg-ax-yellow
                   focus-visible:outline-3 focus-visible:outline-ax-yellow"
        {...props}
      />
      {label && <span className="text-sm leading-snug">{label}</span>}
    </label>
  );
}

/** Pill-style multi-select — squared off, like a kit-number picker. */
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
              "ax-label border-2 px-3 py-2 text-[11px] transition-all active:translate-y-0.5",
              active
                ? "border-ax-ink bg-ax-yellow text-ax-ink shadow-[3px_3px_0_0_var(--edge)]"
                : "border-[var(--border-soft)] text-[var(--text-muted)] hover:border-[var(--border)] hover:text-[var(--text)]",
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
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden",
        "border-2 border-[var(--border)] bg-ax-blue font-display text-ax-paper select-none",
        className,
      )}
      style={{
        width: size,
        height: size,
        fontSize: size * 0.42,
        borderColor: ring,
        boxShadow: ring ? `2px 2px 0 0 ${ring}` : undefined,
      }}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={name} className="size-full object-cover" />
      ) : (
        <span className="pt-px">{initials(name)}</span>
      )}
    </span>
  );
}

/* ── Skeleton & empty ──────────────────────────────────────── */

export function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("ax-skeleton", className)} {...props} />;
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
    <div
      className={cn(
        "flex flex-col items-center justify-center border-2 border-dashed border-[var(--border-soft)] px-6 py-16 text-center",
        className,
      )}
    >
      {icon && (
        <div className="mb-4 flex size-14 items-center justify-center border-2 border-[var(--border)] bg-ax-yellow text-ax-ink">
          {icon}
        </div>
      )}
      <h3 className="font-display text-xl">{title}</h3>
      {description && (
        <p className="mt-2 max-w-sm text-sm text-[var(--text-muted)]">{description}</p>
      )}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

/* ── Progress: segmented, like a stadium clock ─────────────── */

export function Progress({
  value,
  label,
  className,
  barClassName,
  height = 10,
  segments = 0,
}: {
  value: number;
  /** What the bar measures, for screen readers: "Spots taken", "Your XP". */
  label: string;
  className?: string;
  barClassName?: string;
  height?: number;
  segments?: number;
}) {
  const pct = Math.max(0, Math.min(100, value));

  if (segments > 0) {
    const filled = Math.round((pct / 100) * segments);
    return (
      <div className={cn("flex gap-1", className)} role="progressbar"
        aria-label={label}
        aria-valuenow={Math.round(pct)}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        {Array.from({ length: segments }, (_, i) => (
          <span
            key={i}
            className={cn(
              "flex-1 border border-[var(--border)] transition-colors duration-300",
              i < filled ? "bg-ax-yellow" : "bg-transparent",
            )}
            style={{ height }}
          />
        ))}
      </div>
    );
  }

  return (
    <div
      className={cn("w-full border-2 border-[var(--border)] bg-[var(--bg-subtle)]", className)}
      style={{ height }}
      role="progressbar"
      aria-label={label}
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={cn("h-full bg-ax-yellow transition-[width] duration-700 ease-out", barClassName)}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

/* ── Stat: a scoreboard block ──────────────────────────────── */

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
    <div
      className={cn(
        "group relative overflow-hidden border-2 border-[var(--border)] bg-[var(--bg-elevated)] p-4",
        className,
      )}
    >
      {/* accent rule down the left edge */}
      <span
        className="absolute inset-y-0 left-0 w-1.5 transition-[width] duration-200 group-hover:w-2.5"
        style={{ background: accent ?? "var(--color-ax-blue)" }}
      />
      <div className="flex items-start justify-between gap-3 pl-3">
        <div className="min-w-0">
          <p className="ax-label truncate text-[10px] text-[var(--text-muted)]">{label}</p>
          <p className="ax-figure mt-2 text-3xl">{value}</p>
          {sub && <p className="mt-1.5 text-xs text-[var(--text-muted)]">{sub}</p>}
        </div>
        {icon && (
          <span className="shrink-0 opacity-25 transition-opacity group-hover:opacity-100" style={{ color: accent }}>
            {icon}
          </span>
        )}
      </div>
    </div>
  );
}

/* ── Panel head: SectionHeading at widget scale ────────────── */

/**
 * The anchor for a panel inside a page: the title in Anton pushed up against
 * a rule, with the link, count or chip riding on the end of it. Same idea as
 * SectionHeading, sized for a card rather than a section.
 */
export function PanelHead({
  title,
  icon,
  sub,
  action,
  className,
}: {
  title: string;
  icon?: React.ReactNode;
  sub?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mb-4", className)}>
      <div className="flex items-center gap-3">
        {icon && <span className="shrink-0 text-[var(--text-muted)]">{icon}</span>}
        <h2 className="font-display text-xl leading-none">{title}</h2>
        <span aria-hidden className="h-0.5 flex-1 bg-[var(--border)]" />
        {action}
      </div>
      {sub && (
        <p className="ax-label mt-2.5 text-[10px] leading-relaxed text-[var(--text-muted)]">
          {sub}
        </p>
      )}
    </div>
  );
}

/* ── Divider ───────────────────────────────────────────────── */

export function Divider({ label, className }: { label?: string; className?: string }) {
  if (!label) return <hr className={cn("border-t-2 border-[var(--border)]", className)} />;
  return (
    <div className={cn("flex items-center gap-4", className)}>
      <span className="ax-label text-[11px] text-[var(--text)]">{label}</span>
      <hr className="flex-1 border-t-2 border-[var(--border)]" />
    </div>
  );
}

/* ── Tabs: an underline bar, not a pill group ──────────────── */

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
        "no-scrollbar flex gap-6 overflow-x-auto border-b-2 border-[var(--border)]",
        className,
      )}
      role="tablist"
    >
      {tabs.map((t) => {
        const on = active === t.key;
        return (
          <button
            key={t.key}
            role="tab"
            aria-selected={on}
            onClick={() => onChange(t.key)}
            className={cn(
              "ax-label relative shrink-0 pb-2.5 pt-1 text-[11px] transition-colors",
              on ? "text-[var(--text)]" : "text-[var(--text-muted)] hover:text-[var(--text)]",
            )}
          >
            <span className="flex items-center gap-1.5">
              {t.label}
              {typeof t.count === "number" && (
                <span
                  className={cn(
                    "px-1.5 py-0.5 text-[10px] tabular-nums",
                    on ? "bg-ax-yellow text-ax-ink" : "bg-[var(--bg-subtle)] text-[var(--text-muted)]",
                  )}
                >
                  {t.count}
                </span>
              )}
            </span>
            {on && <span className="absolute inset-x-0 -bottom-0.5 h-1 bg-ax-yellow" />}
          </button>
        );
      })}
    </div>
  );
}

/* ── Table shells ──────────────────────────────────────────── */

export function TableWrap({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "overflow-x-auto border-2 border-[var(--border)] bg-[var(--bg-elevated)]",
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
        "ax-label whitespace-nowrap px-4 py-3 text-left text-[10px] text-[var(--text-muted)]",
        className,
      )}
      {...props}
    />
  );
}

export function Td({ className, ...props }: React.TdHTMLAttributes<HTMLTableCellElement>) {
  return <td className={cn("px-4 py-3 align-middle text-sm", className)} {...props} />;
}
