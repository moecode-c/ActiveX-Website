import type * as React from "react";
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
      { href: "/sponsors", label: "Partners" },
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

const SOCIALS = [
  { icon: Instagram, label: "Instagram", href: "#" },
  { icon: Facebook, label: "Facebook", href: "#" },
  { icon: Linkedin, label: "LinkedIn", href: "#" },
  { icon: Mail, label: "Contact", href: "#" },
];

export function SiteFooter() {
  return (
    <footer className="ax-grain relative overflow-hidden bg-ax-ink text-ax-paper">
      <div aria-hidden className="ax-stripes-diagonal absolute inset-0 text-white/[0.04]" />

      <div aria-hidden className="pointer-events-none absolute -right-20 -top-16 opacity-[0.07]">
        <Stamp size={360} />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 pb-10 pt-16 sm:px-6">
        <div className="grid gap-12 md:grid-cols-[1.5fr_repeat(3,1fr)]">
          <div>
            <Logo size={34} />
            <p className="mt-5 max-w-xs text-sm leading-relaxed text-white/60">
              The sports club at {CLUB.university}. Train, compete, volunteer, and climb.
            </p>

            <div className="mt-7 flex gap-2.5">
              {SOCIALS.map(({ icon: Icon, label, href }) => (
                <a
                  key={label}
                  href={href}
                  aria-label={label}
                  className="inline-flex size-10 items-center justify-center border-2 border-white/25 text-white/70
                             transition-all hover:-translate-y-0.5 hover:border-ax-yellow hover:bg-ax-yellow hover:text-ax-ink"
                >
                  <Icon className="size-4" />
                </a>
              ))}
            </div>
          </div>

          {COLUMNS.map((col) => (
            <div key={col.title}>
              <h3 className="ax-label border-b-2 border-white/20 pb-3 text-[11px] text-ax-yellow">
                {col.title}
              </h3>
              <ul className="mt-4 space-y-3">
                {col.links.map((l) => (
                  <li key={`${col.title}-${l.label}`}>
                    <Link
                      href={l.href}
                      className="font-condensed text-[15px] text-white/65 transition-colors hover:text-ax-yellow"
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Oversized wordmark, cropped by the footer edge */}
        <div aria-hidden className="mt-16 select-none overflow-hidden">
          <p
            className="ax-outline whitespace-nowrap font-display text-[clamp(4rem,17vw,13rem)] leading-[0.8]"
            style={{ "--outline": "rgb(254 213 1 / 0.35)" } as React.CSSProperties}
          >
            {CLUB.tagline}
          </p>
        </div>

        <div className="mt-8 flex flex-col items-center justify-between gap-3 border-t-2 border-white/20 pt-6 sm:flex-row">
          <p className="ax-label text-[10px] text-white/45">
            © {new Date().getFullYear()} {CLUB.fullName}
          </p>
          <p className="ax-label text-[10px] text-white/45">
            Built by ActiveX Media &amp; Design
          </p>
        </div>
      </div>
    </footer>
  );
}
