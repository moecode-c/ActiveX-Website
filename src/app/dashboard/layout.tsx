import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { requireAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/dashboard", label: "Overview" },
  { href: "/dashboard/activities", label: "My activities" },
  { href: "/dashboard/progress", label: "Progress" },
  { href: "/dashboard/analytics", label: "My stats" },
  { href: "/dashboard/trivia", label: "Trivia" },
];

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await requireAuth();

  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader
        session={{ name: session.name, role: session.role, avatar: session.avatar }}
      />

      {/* Broadcast furniture, not a tab bar: condensed caps on an ink rule. */}
      <div className="border-b-2 border-[var(--border)] bg-[var(--bg-subtle)]">
        <nav className="no-scrollbar mx-auto flex max-w-7xl gap-7 overflow-x-auto px-4 sm:px-6">
          {TABS.map((t) => (
            <Link
              key={t.href}
              href={t.href}
              className={cn(
                "ax-label group relative shrink-0 py-4 text-[11px] text-[var(--text-muted)]",
                "transition-colors hover:text-[var(--text)]",
              )}
            >
              {t.label}
              <span
                aria-hidden
                className="absolute inset-x-0 -bottom-0.5 h-1 origin-left scale-x-0 bg-ax-yellow transition-transform duration-200 group-hover:scale-x-100"
              />
            </Link>
          ))}
        </nav>
      </div>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">{children}</main>
      <SiteFooter />
    </div>
  );
}
