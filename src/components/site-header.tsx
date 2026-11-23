"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { LayoutDashboard, LogIn, LogOut, Menu, Shield, X } from "lucide-react";
import { logout } from "@/app/actions/auth";
import { Logo } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";
import { ScrollProgress } from "@/components/kinetic";
import { Button, Avatar } from "@/components/ui";
import { cn } from "@/lib/utils";
import { ROLE_LABEL, type Role } from "@/lib/constants";

const LINKS = [
  { href: "/events", label: "Events" },
  { href: "/league", label: "League" },
  { href: "/leaderboard", label: "Board" },
  { href: "/magazine", label: "Magazine" },
  { href: "/sponsors", label: "Partners" },
  { href: "/about", label: "About" },
];

export function SiteHeader({
  session,
}: {
  session: { name: string; role: Role; avatar?: string } | null;
}) {
  const pathname = usePathname();
  const [open, setOpen] = React.useState(false);
  const [scrolled, setScrolled] = React.useState(false);

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  React.useEffect(() => setOpen(false), [pathname]);

  const isBoard = session && session.role !== "member";

  return (
    <header className="sticky top-0 z-50">
      <ScrollProgress />

      <div
        className={cn(
          "border-b-2 bg-[var(--bg)]/95 backdrop-blur-xl transition-all duration-300",
          scrolled ? "border-[var(--border)]" : "border-transparent",
        )}
      >
        <div
          className={cn(
            "mx-auto flex max-w-7xl items-center justify-between gap-6 px-4 transition-all duration-300 sm:px-6",
            scrolled ? "h-14" : "h-20",
          )}
        >
          <Link href="/" className="transition-transform duration-200 hover:-rotate-2">
            <Logo size={scrolled ? 26 : 32} priority />
          </Link>

          <nav className="hidden items-center gap-8 md:flex">
            {LINKS.map((l) => {
              const active = pathname === l.href || pathname.startsWith(`${l.href}/`);
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  className={cn(
                    "ax-label relative py-1.5 text-[12px] transition-colors",
                    active ? "text-[var(--text)]" : "text-[var(--text-muted)] hover:text-[var(--text)]",
                  )}
                >
                  {l.label}
                  {active && (
                    <motion.span
                      layoutId="nav-bar"
                      className="absolute -bottom-0.5 left-0 h-[3px] w-full bg-ax-yellow"
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2.5">
            <ThemeToggle className="hidden sm:inline-flex" />

            {session ? (
              <div className="hidden items-center gap-2.5 sm:flex">
                {isBoard && (
                  <Link href="/admin">
                    <Button variant="outline" size="sm" icon={<Shield className="size-3.5" />}>
                      Admin
                    </Button>
                  </Link>
                )}
                <Link
                  href="/dashboard"
                  className="group flex items-center gap-2.5 border-2 border-transparent py-0.5 pl-0.5 pr-2.5 transition-colors hover:border-[var(--border)]"
                >
                  <Avatar name={session.name} src={session.avatar} size={30} />
                  <span className="ax-label text-[11px]">{session.name.split(" ")[0]}</span>
                </Link>
                <form action={logout}>
                  <Button
                    type="submit"
                    variant="ghost"
                    size="sm"
                    icon={<LogOut className="size-3.5" />}
                  >
                    Log out
                  </Button>
                </form>
              </div>
            ) : (
              <div className="hidden items-center gap-2.5 sm:flex">
                <Link href="/login">
                  <Button variant="ghost" size="sm" icon={<LogIn className="size-3.5" />}>
                    Log in
                  </Button>
                </Link>
                <Link href="/join">
                  <Button variant="spark" size="sm">
                    Join
                  </Button>
                </Link>
              </div>
            )}

            <button
              onClick={() => setOpen((v) => !v)}
              aria-label="Menu"
              aria-expanded={open}
              className="inline-flex size-10 items-center justify-center border-2 border-[var(--border)] transition-colors hover:bg-ax-yellow md:hidden"
            >
              {open ? <X className="size-4" /> : <Menu className="size-4" />}
            </button>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0 }}
            animate={{ height: "auto" }}
            exit={{ height: 0 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden border-b-2 border-[var(--border)] bg-[var(--bg-elevated)] md:hidden"
          >
            <nav className="mx-auto max-w-7xl px-4 py-2 sm:px-6">
              {LINKS.map((l, i) => (
                <motion.div
                  key={l.href}
                  initial={{ opacity: 0, x: -16 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.04 * i }}
                >
                  <Link
                    href={l.href}
                    className="ax-label flex items-center justify-between border-b-2 border-[var(--border-soft)] py-4 text-sm transition-colors hover:text-ax-blue dark:hover:text-ax-blue-300"
                  >
                    {l.label}
                    <span className="ax-figure text-xs text-[var(--text-muted)]">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                  </Link>
                </motion.div>
              ))}

              <div className="flex items-center gap-2.5 py-4">
                <ThemeToggle />
                {session ? (
                  <>
                    <Link href="/dashboard" className="flex-1">
                      <Button className="w-full" icon={<LayoutDashboard className="size-4" />}>
                        Dashboard
                      </Button>
                    </Link>
                    {isBoard && (
                      <Link href="/admin">
                        <Button variant="outline" icon={<Shield className="size-4" />}>
                          {ROLE_LABEL[session.role]}
                        </Button>
                      </Link>
                    )}
                    <form action={logout}>
                      <Button
                        type="submit"
                        variant="ghost"
                        aria-label="Log out"
                        icon={<LogOut className="size-4" />}
                      />
                    </form>
                  </>
                ) : (
                  <>
                    <Link href="/login" className="flex-1">
                      <Button variant="outline" className="w-full">
                        Log in
                      </Button>
                    </Link>
                    <Link href="/join" className="flex-1">
                      <Button variant="spark" className="w-full">
                        Join
                      </Button>
                    </Link>
                  </>
                )}
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
