"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Zap } from "lucide-react";
import { ParticleField, Stamp } from "@/components/brand";
import { Button } from "@/components/ui";
import { Magnetic } from "@/components/motion";
import { CLUB } from "@/lib/constants";

const WORDS = ["Train.", "Compete.", "Level up."];

export function Hero({ signedIn }: { signedIn: boolean }) {
  const reduced = useReducedMotion();

  return (
    <section className="relative isolate overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 -z-10">
        <div className="ax-grid-bg absolute inset-0 opacity-40" />
        <div className="absolute inset-0 bg-gradient-to-b from-ax-blue-50/70 via-transparent to-transparent dark:from-ax-ink-800/60" />
        <div
          className="absolute -left-40 top-10 size-[28rem] rounded-full blur-3xl"
          style={{ background: "radial-gradient(circle, rgba(32,63,215,0.18), transparent 70%)" }}
        />
        <div
          className="absolute -right-32 top-40 size-[24rem] rounded-full blur-3xl"
          style={{ background: "radial-gradient(circle, rgba(254,213,1,0.22), transparent 70%)" }}
        />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 pb-20 pt-16 sm:px-6 sm:pb-28 sm:pt-24">
        <ParticleField />

        <div className="relative grid items-center gap-12 lg:grid-cols-[1.15fr_1fr]">
          <div>
            <motion.div
              initial={reduced ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="inline-flex items-center gap-2 rounded-full border border-ax-blue-300/50 bg-ax-blue-50 px-3.5 py-1.5 text-xs font-semibold text-ax-blue-700 dark:bg-ax-ink-700 dark:text-ax-blue-300"
            >
              <Zap className="size-3.5 fill-ax-yellow text-ax-yellow" />
              The sports club at {CLUB.university.split("—")[0].trim()}
            </motion.div>

            <h1 className="mt-6 font-display text-5xl font-extrabold leading-[0.95] tracking-tight sm:text-7xl">
              {WORDS.map((w, i) => (
                <motion.span
                  key={w}
                  className="block"
                  initial={reduced ? false : { opacity: 0, y: 28 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 + i * 0.1, duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
                >
                  {i === 2 ? <span className="ax-gradient-text">{w}</span> : w}
                </motion.span>
              ))}
            </h1>

            <motion.p
              initial={reduced ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.45, duration: 0.6 }}
              className="mt-6 max-w-lg text-lg leading-relaxed text-[var(--text-muted)]"
            >
              Join sessions, earn XP, keep your streak alive, and climb the leaderboard.
              ActiveX turns showing up into something worth competing for.
            </motion.p>

            <motion.div
              initial={reduced ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.58, duration: 0.5 }}
              className="mt-9 flex flex-wrap items-center gap-3"
            >
              <Magnetic>
                <Link href={signedIn ? "/dashboard" : "/join"}>
                  <Button size="lg" variant="spark" icon={<ArrowRight className="size-4" />}>
                    {signedIn ? "Go to dashboard" : "Join ActiveX"}
                  </Button>
                </Link>
              </Magnetic>
              <Link href="/events">
                <Button size="lg" variant="outline">
                  Browse events
                </Button>
              </Link>
            </motion.div>

            <motion.p
              initial={reduced ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.8 }}
              className="mt-8 font-display text-sm font-bold text-ax-blue dark:text-ax-yellow"
            >
              {CLUB.tagline} <span className="text-[var(--text-muted)]">#{CLUB.subTagline}</span>
            </motion.p>
          </div>

          <motion.div
            className="relative mx-auto hidden lg:block"
            initial={reduced ? false : { opacity: 0, scale: 0.86, rotate: -8 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            transition={{ delay: 0.3, duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
          >
            <div style={{ animation: reduced ? undefined : "var(--animate-float)" }}>
              <Stamp size={400} plate="dark" className="drop-shadow-2xl" />
            </div>
            <div
              className="absolute inset-0 -z-10 blur-3xl"
              style={{
                background: "radial-gradient(circle, rgba(254,213,1,0.25), transparent 65%)",
              }}
            />
          </motion.div>
        </div>
      </div>
    </section>
  );
}
