import { Chip } from "@/components/ui";
import { Reveal } from "@/components/motion";
import { cn } from "@/lib/utils";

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
    <Reveal
      className={cn(
        "flex flex-wrap items-end justify-between gap-4 py-10 sm:py-14",
        className,
      )}
    >
      <div>
        {eyebrow && (
          <Chip color="#203FD7" dot>
            {eyebrow}
          </Chip>
        )}
        <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
          {title}
        </h1>
        {description && (
          <p className="mt-3 max-w-xl text-[var(--text-muted)]">{description}</p>
        )}
      </div>
      {action}
    </Reveal>
  );
}
