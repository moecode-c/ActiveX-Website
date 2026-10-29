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

      <div className="border-b border-[var(--border)] bg-[var(--bg-subtle)]">
        <nav className="no-scrollbar mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 sm:px-6">
          {TABS.map((t) => (
            <Link
              key={t.href}
              href={t.href}
              className={cn(
                "shrink-0 border-b-2 border-transparent px-3 py-3 text-sm font-medium text-[var(--text-muted)]",
                "transition-colors hover:text-[var(--text)]",
              )}
            >
              {t.label}
            </Link>
          ))}
        </nav>
      </div>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">{children}</main>
      <SiteFooter />
    </div>
  );
}
