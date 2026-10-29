"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { LayoutDashboard, LogIn, Menu, Shield, X } from "lucide-react";
import { Logo } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button, Avatar } from "@/components/ui";
import { cn } from "@/lib/utils";
import { ROLE_LABEL, type Role } from "@/lib/constants";

const LINKS = [
  { href: "/events", label: "Events" },
  { href: "/league", label: "League" },
  { href: "/leaderboard", label: "Leaderboard" },
  { href: "/sponsors", label: "Sponsors" },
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
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  React.useEffect(() => setOpen(false), [pathname]);

  const isBoard = session && session.role !== "member";

  return (
    <header
      className={cn(
        "sticky top-0 z-50 transition-all duration-300",
        scrolled
          ? "border-b border-[var(--border)] bg-[var(--bg)]/85 backdrop-blur-xl"
          : "border-b border-transparent bg-transparent",
      )}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="transition-transform hover:scale-[1.03]">
          <Logo size={28} priority />
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {LINKS.map((l) => {
            const active = pathname === l.href || pathname.startsWith(`${l.href}/`);
            return (
              <Link
                key={l.href}
                href={l.href}
                className={cn(
                  "relative rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  active ? "text-ax-blue dark:text-white" : "text-[var(--text-muted)] hover:text-[var(--text)]",
                )}
              >
                {l.label}
                {active && (
                  <motion.span
                    layoutId="nav-underline"
                    className="absolute inset-x-3 -bottom-px h-0.5 rounded-full bg-ax-yellow"
                  />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle className="hidden sm:inline-flex" />

          {session ? (
            <div className="hidden items-center gap-2 sm:flex">
              {isBoard && (
                <Link href="/admin">
                  <Button variant="outline" size="sm" icon={<Shield className="size-3.5" />}>
                    Admin
                  </Button>
                </Link>
              )}
              <Link href="/dashboard" className="flex items-center gap-2 rounded-xl p-1 pr-2.5 transition-colors hover:bg-[var(--bg-subtle)]">
                <Avatar name={session.name} src={session.avatar} size={30} />
                <span className="text-sm font-medium">{session.name.split(" ")[0]}</span>
              </Link>
            </div>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Link href="/login">
                <Button variant="ghost" size="sm" icon={<LogIn className="size-3.5" />}>
                  Log in
                </Button>
              </Link>
              <Link href="/join">
                <Button variant="spark" size="sm">
                  Join ActiveX
                </Button>
              </Link>
            </div>
          )}

          <button
            onClick={() => setOpen((v) => !v)}
            aria-label="Menu"
            aria-expanded={open}
            className="inline-flex size-9 items-center justify-center rounded-xl border border-[var(--border)] md:hidden"
          >
            {open ? <X className="size-4" /> : <Menu className="size-4" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden border-t border-[var(--border)] bg-[var(--bg)] md:hidden"
          >
            <nav className="flex flex-col gap-1 p-4">
              {LINKS.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  className="rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-[var(--bg-subtle)]"
                >
                  {l.label}
                </Link>
              ))}
              <div className="mt-2 flex items-center gap-2 border-t border-[var(--border)] pt-3">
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
