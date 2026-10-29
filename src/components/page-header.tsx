import { Reveal } from "@/components/motion";
import { cn } from "@/lib/utils";

/**
 * The standing header for interior pages: a tracked kicker on a rule, then
 * the title set as a poster line. Same anchor as the home page sections, so
 * the whole site reads from one system.
 */
export function PageHeader({
  eyebrow,
  title,
  description,
  action,
  className,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <Reveal className={cn("border-b-2 border-[var(--border)] py-12 sm:py-16", className)}>
      {eyebrow && (
        <div className="mb-5 flex items-center gap-3">
          <span className="h-2 w-8 bg-ax-yellow" />
          <span className="ax-label text-[11px] text-[var(--text-muted)]">{eyebrow}</span>
          <span className="h-0.5 flex-1 bg-[var(--border)]" />
        </div>
      )}

      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <h1 className="font-display text-5xl leading-[0.88] sm:text-6xl lg:text-7xl">{title}</h1>
          {description && (
            <p className="mt-5 max-w-xl text-base leading-relaxed text-[var(--text-muted)]">
              {description}
            </p>
          )}
        </div>
        {action}
      </div>
    </Reveal>
  );
}
