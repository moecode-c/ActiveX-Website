"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { Stamp } from "@/components/brand";
import { Button } from "@/components/ui";
import { Magnetic } from "@/components/motion";
import { HazardRule, Marquee, PosterLine, Spotlight } from "@/components/kinetic";
import { CLUB } from "@/lib/constants";

const TICKER = [
  "FOOTBALL",
  "BASKETBALL",
  "VOLLEYBALL",
  "PADEL",
  "SWIMMING",
  "HANDBALL",
  "ATHLETICS",
  "TABLE TENNIS",
  "CHESS",
  "MARTIAL ARTS",
];

/**
 * The hero is navy in both themes. The stamp is navy ink, so it needs a light
 * disc regardless, and a fixed dark slab gives the poster type somewhere solid
 * to sit instead of floating on a page background.
 */
export function Hero({ signedIn }: { signedIn: boolean }) {
  const reduced = useReducedMotion();

  return (
    <section className="relative isolate overflow-hidden bg-ax-ink text-ax-paper">
      <Spotlight className="ax-grain">
        {/* Texture */}
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="ax-stripes-diagonal absolute inset-0 text-white/[0.055]" />
          <div
            className="absolute -left-40 -top-32 size-[34rem] rounded-full blur-[120px]"
            style={{ background: "rgba(32,63,215,0.5)" }}
          />
          <div
            className="absolute -bottom-40 right-0 size-[30rem] rounded-full blur-[130px]"
            style={{ background: "rgba(254,213,1,0.18)" }}
          />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 pb-14 pt-12 sm:px-6 sm:pb-16 sm:pt-16">
          <div className="grid items-center gap-14 lg:grid-cols-[1.25fr_0.75fr]">
            {/* ── Type ───────────────────────────────────── */}
            <div>
              <motion.div
                initial={reduced ? false : { opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.6 }}
                className="flex items-center gap-3"
              >
                <span className="h-2 w-10 bg-ax-yellow" />
                <span className="ax-label text-[11px] text-ax-yellow">
                  {CLUB.university.split("—")[0].trim()} · Sports Club
                </span>
              </motion.div>

              <h1 className="mt-6 font-display text-[clamp(3rem,11vw,8rem)] leading-[0.84]">
                <span className="block">
                  <PosterLine delay={0.05}>TRAIN.</PosterLine>
                </span>
                <span className="block">
                  <PosterLine delay={0.14}>COMPETE.</PosterLine>
                </span>
                <span className="block text-ax-yellow">
                  <PosterLine delay={0.23}>LEVEL UP.</PosterLine>
                </span>
              </h1>

              <motion.div
                initial={reduced ? false : { opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5, duration: 0.7 }}
                className="mt-7 max-w-xl border-l-4 border-ax-yellow pl-5"
              >
                <p className="text-lg leading-relaxed text-white/75">
                  Join sessions, earn XP, hold your streak and climb the board.
                  ActiveX turns showing up into something worth competing for.
                </p>
              </motion.div>

              <motion.div
                initial={reduced ? false : { opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.62, duration: 0.6 }}
                className="mt-8 flex flex-wrap items-center gap-4"
              >
                <Magnetic>
                  <Link href={signedIn ? "/dashboard" : "/join"}>
                    <Button size="lg" variant="spark" icon={<ArrowRight className="size-4" />}>
                      {signedIn ? "Go to dashboard" : "Join the club"}
                    </Button>
                  </Link>
                </Magnetic>
                <Link href="/events">
                  <Button
                    size="lg"
                    variant="outline"
                    className="border-white/70 text-white hover:bg-white hover:text-ax-ink"
                  >
                    Browse events
                  </Button>
                </Link>
              </motion.div>

              {/* ── Slogan ─────────────────────────────────── */}
              <motion.div
                initial={reduced ? false : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.78, duration: 0.6 }}
                className="mt-12 max-w-xl border-t-2 border-white/20 pt-6"
              >
                <p className="font-display text-2xl leading-[0.95] sm:text-3xl">
                  <span className="text-ax-yellow">You didn&apos;t quit.</span>{" "}
                  <span className="text-ax-paper">You paused.</span>
                </p>
                <p className="ax-label mt-3 text-[12px] text-white/55">
                  #{CLUB.subTagline}
                </p>
              </motion.div>
            </div>

            {/* ── Stamp ──────────────────────────────────── */}
            <motion.div
              className="relative mx-auto hidden w-full max-w-md lg:block"
              initial={reduced ? false : { opacity: 0, scale: 0.8, rotate: -14 }}
              animate={{ opacity: 1, scale: 1, rotate: 0 }}
              transition={{ delay: 0.25, duration: 1, ease: [0.16, 1, 0.3, 1] }}
            >
              <div style={{ animation: reduced ? undefined : "var(--animate-float)" }}>
                <Stamp size={400} plate />
              </div>
            </motion.div>
          </div>
        </div>
      </Spotlight>

      {/* ── Ticker ───────────────────────────────────────── */}
      <div className="relative border-y-2 border-ax-yellow bg-ax-ink">
        <Marquee
          className="ax-label py-3 text-[13px] text-ax-paper"
          items={TICKER}
          separator={<span className="text-ax-yellow">/</span>}
        />
      </div>

      <HazardRule height={8} />
    </section>
  );
}
