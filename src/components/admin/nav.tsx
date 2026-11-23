"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Award,
  BarChart3,
  BookOpen,
  CalendarDays,
  ExternalLink,
  FileText,
  Gauge,
  Handshake,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  QrCode,
  ScrollText,
  Settings as SettingsIcon,
  Shield,
  Trophy,
  Users,
  Brain,
  X,
} from "lucide-react";
import { Logo } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";
import { Avatar, Chip } from "@/components/ui";
import { logout } from "@/app/actions/auth";
import { cn } from "@/lib/utils";
import { ROLE_LABEL, ROLE_PERMISSIONS, type Permission, type Role } from "@/lib/constants";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  permission: Permission;
  badge?: number;
}

const SECTIONS: { title: string; items: NavItem[] }[] = [
  {
    title: "Club",
    items: [
      { href: "/admin", label: "Overview", icon: LayoutDashboard, permission: "members.view" },
      {
        href: "/admin/applications",
        label: "Applications",
        icon: FileText,
        permission: "applications.view",
      },
      { href: "/admin/members", label: "Members", icon: Users, permission: "members.view" },
      {
        href: "/admin/roles",
        label: "Roles & Departments",
        icon: Shield,
        permission: "roles.assign_head",
      },
    ],
  },
  {
    title: "Operations",
    items: [
      { href: "/admin/events", label: "Events", icon: CalendarDays, permission: "events.manage" },
      {
        href: "/admin/attendance",
        label: "Attendance",
        icon: QrCode,
        permission: "attendance.scan",
      },
      {
        href: "/admin/announcements",
        label: "Announcements",
        icon: Megaphone,
        permission: "announcements.manage",
      },
      { href: "/admin/magazine", label: "Magazine", icon: BookOpen, permission: "magazine.manage" },
    ],
  },
  {
    title: "Competition",
    items: [
      {
        href: "/admin/tournaments",
        label: "Tournaments",
        icon: Trophy,
        permission: "tournaments.manage",
      },
      { href: "/admin/trivia", label: "Trivia", icon: Brain, permission: "trivia.manage" },
      {
        href: "/admin/gamification",
        label: "Gamification",
        icon: Award,
        permission: "xp.award",
      },
    ],
  },
  {
    title: "Club business",
    items: [
      { href: "/admin/sponsors", label: "Sponsors", icon: Handshake, permission: "sponsors.manage" },
      { href: "/admin/analytics", label: "Analytics", icon: BarChart3, permission: "analytics.view" },
      { href: "/admin/audit", label: "Audit log", icon: ScrollText, permission: "audit.view" },
      {
        href: "/admin/settings",
        label: "Settings",
        icon: SettingsIcon,
        permission: "settings.manage",
      },
    ],
  },
];

export function AdminNav({
  user,
  pendingApplications,
}: {
  user: { name: string; role: Role; avatar?: string; departmentName?: string | null };
  pendingApplications: number;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = React.useState(false);

  React.useEffect(() => setMobileOpen(false), [pathname]);

  const allowed = ROLE_PERMISSIONS[user.role] ?? [];
  const sections = SECTIONS.map((s) => ({
    ...s,
    items: s.items.filter((i) => allowed.includes(i.permission)),
  })).filter((s) => s.items.length);

  const body = (
    <>
      <div className="flex items-center justify-between px-5 py-5">
        <Link href="/admin">
          <Logo size={26} />
        </Link>
        <button
          onClick={() => setMobileOpen(false)}
          className="p-1.5 text-[var(--text-muted)] lg:hidden" aria-label="Close menu"
        >
          <X className="size-4" />
        </button>
      </div>

      <div className="mx-3 mb-4 border-2 border-[var(--border)] bg-[var(--bg-subtle)] p-3">
        <div className="flex items-center gap-2.5">
          <Avatar name={user.name} src={user.avatar} size={34} ring="#FED501" />
          <div className="min-w-0">
            <p className="truncate font-display text-lg leading-none">{user.name}</p>
            <p className="ax-label mt-1.5 truncate text-[9px] text-[var(--text-muted)]">
              {ROLE_LABEL[user.role]}
              {user.departmentName ? ` · ${user.departmentName}` : ""}
            </p>
          </div>
        </div>
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-3 pb-4">
        {sections.map((section) => (
          <div key={section.title}>
            <div className="mb-2 flex items-center gap-2.5 px-2.5">
              <p className="ax-label text-[9px] text-[var(--text-muted)]">{section.title}</p>
              <span aria-hidden className="h-0.5 flex-1 bg-[var(--border-soft)]" />
            </div>
            <ul className="space-y-0.5">
              {section.items.map((item) => {
                const active =
                  item.href === "/admin"
                    ? pathname === "/admin"
                    : pathname.startsWith(item.href);
                const count = item.href === "/admin/applications" ? pendingApplications : 0;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className={cn(
                        "relative flex items-center gap-2.5 px-2.5 py-2 font-condensed text-sm font-semibold transition-colors",
                        active
                          ? "bg-ax-blue text-white"
                          : "text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text)]",
                      )}
                    >
                      {active && (
                        <span aria-hidden className="absolute inset-y-0 left-0 w-1 bg-ax-yellow" />
                      )}
                      <item.icon className="size-4 shrink-0" />
                      <span className="flex-1 truncate">{item.label}</span>
                      {count > 0 && (
                        <span
                          className={cn(
                            "ax-label px-1.5 py-0.5 text-[10px] tabular-nums",
                            active ? "bg-ax-ink/40" : "bg-ax-yellow text-ax-ink",
                          )}
                        >
                          {count}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t-2 border-[var(--border)] p-3">
        <Link
          href="/" className="flex items-center gap-2.5 px-2.5 py-2 text-sm font-medium text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text)]"
        >
          <ExternalLink className="size-4" />
          View public site
        </Link>
        <Link
          href="/dashboard" className="flex items-center gap-2.5 px-2.5 py-2 text-sm font-medium text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text)]"
        >
          <Gauge className="size-4" />
          My dashboard
        </Link>
        <form action={logout}>
          <button
            type="submit" className="flex w-full items-center gap-2.5 px-2.5 py-2 text-sm font-medium text-[var(--text-muted)] transition-colors hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
          >
            <LogOut className="size-4" />
            Log out
          </button>
        </form>
      </div>
    </>
  );

  return (
    <>
      {/* Mobile top bar */}
      <div className="sticky top-0 z-40 flex items-center justify-between border-b-2 border-[var(--border)] bg-[var(--bg)]/90 px-4 py-3 backdrop-blur-xl lg:hidden">
        <button
          onClick={() => setMobileOpen(true)}
          aria-label="Open menu"
          className="ax-cut-sm inline-flex size-9 items-center justify-center border-2 border-[var(--border)]"
        >
          <Menu className="size-4" />
        </button>
        <Logo size={24} />
        <div className="flex items-center gap-2">
          {pendingApplications > 0 && (
            <Chip color="#FED501" dot>
              {pendingApplications}
            </Chip>
          )}
          <ThemeToggle />
        </div>
      </div>

      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r-2 border-[var(--border)] bg-[var(--bg-elevated)] lg:flex">
        {body}
      </aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-100 lg:hidden">
            <motion.div
              className="absolute inset-0 bg-ax-ink/55 backdrop-blur-sm" initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
            />
            <motion.aside
              className="absolute inset-y-0 left-0 flex w-72 flex-col border-r-2 border-[var(--border)] bg-[var(--bg-elevated)]" initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            >
              {body}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
