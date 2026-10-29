import Link from "next/link";
import { Instagram, Facebook, Linkedin, Mail } from "lucide-react";
import { Logo, Stamp } from "@/components/brand";
import { CLUB } from "@/lib/constants";

const COLUMNS = [
  {
    title: "Club",
    links: [
      { href: "/about", label: "About" },
      { href: "/events", label: "Events" },
      { href: "/join", label: "Join ActiveX" },
      { href: "/sponsors", label: "Sponsors" },
    ],
  },
  {
    title: "Compete",
    links: [
      { href: "/league", label: "Tournaments" },
      { href: "/leaderboard", label: "Leaderboard" },
      { href: "/league", label: "University League" },
    ],
  },
  {
    title: "Members",
    links: [
      { href: "/dashboard", label: "Dashboard" },
      { href: "/dashboard/progress", label: "My progress" },
      { href: "/dashboard/analytics", label: "My stats" },
      { href: "/login", label: "Log in" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="relative mt-24 overflow-hidden border-t border-[var(--border)] bg-[var(--bg-subtle)]">
      <div className="pointer-events-none absolute -right-16 -top-16 opacity-[0.06]">
        <Stamp size={320} />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="grid gap-10 md:grid-cols-[1.4fr_repeat(3,1fr)]">
          <div>
            <Logo size={30} />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-[var(--text-muted)]">
              The sports club at {CLUB.university}. Train, compete, volunteer, and climb.
            </p>
            <p className="mt-4 font-display text-sm font-bold text-ax-blue dark:text-ax-yellow">
              {CLUB.tagline}
            </p>
            <div className="mt-5 flex gap-2">
              {[
                { icon: Instagram, label: "Instagram", href: "#" },
                { icon: Facebook, label: "Facebook", href: "#" },
                { icon: Linkedin, label: "LinkedIn", href: "#" },
                { icon: Mail, label: "Contact", href: "#" },
              ].map(({ icon: Icon, label, href }) => (
                <a
                  key={label}
                  href={href}
                  aria-label={label}
                  className="inline-flex size-9 items-center justify-center rounded-xl border border-[var(--border)]
                             bg-[var(--bg)] text-[var(--text-muted)] transition-all
                             hover:-translate-y-0.5 hover:border-ax-blue hover:text-ax-blue"
                >
                  <Icon className="size-4" />
                </a>
              ))}
            </div>
          </div>

          {COLUMNS.map((col) => (
            <div key={col.title}>
              <h3 className="font-display text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                {col.title}
              </h3>
              <ul className="mt-4 space-y-2.5">
                {col.links.map((l) => (
                  <li key={`${col.title}-${l.label}`}>
                    <Link
                      href={l.href}
                      className="text-sm text-[var(--text-muted)] transition-colors hover:text-ax-blue dark:hover:text-ax-yellow"
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-[var(--border)] pt-6 sm:flex-row">
          <p className="text-xs text-[var(--text-muted)]">
            © {new Date().getFullYear()} {CLUB.fullName} · {CLUB.university}
          </p>
          <p className="text-xs text-[var(--text-muted)]">
            Built by the ActiveX Media &amp; Design department
          </p>
        </div>
      </div>
    </footer>
  );
}
