"use client";

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Cake, PartyPopper } from "lucide-react";
import { Button } from "@/components/ui";
import { CLUB } from "@/lib/constants";

/**
 * The birthday takeover.
 *
 * It fires once a year, so it is allowed to be loud: balloons climb past the
 * edges, confetti goes off in waves, and the member's own name is the biggest
 * thing on the screen. Dismissing it is deliberate — unlike the level-up
 * overlay this one does not time out, because it is theirs to look at.
 */

const BALLOON_COLORS = ["#FED501", "#203FD7", "#FF4D6D", "#4C9F70", "#7C5CD6", "#E07B39"];
const CONFETTI_COLORS = ["#FED501", "#203FD7", "#FFFFFF", "#FF4D6D", "#4C9F70"];

/** Keeps the party to one appearance per member per year. */
function seenKey(userId: string, year: number) {
  return `ax-birthday-${userId}-${year}`;
}

function alreadySeen(userId: string, year: number) {
  try {
    return window.localStorage.getItem(seenKey(userId, year)) === "1";
  } catch {
    // Private windows and blocked site data throw here. Showing the party
    // twice is a far smaller failure than crashing the dashboard.
    return false;
  }
}

function markSeen(userId: string, year: number) {
  try {
    window.localStorage.setItem(seenKey(userId, year), "1");
  } catch {
    /* nothing to do — see above */
  }
}

/** Twelve balloons on fixed tracks, so the climb reads as a crowd, not a line. */
const BALLOONS = Array.from({ length: 12 }, (_, i) => ({
  left: 4 + i * 8 + ((i % 3) - 1) * 2,
  color: BALLOON_COLORS[i % BALLOON_COLORS.length],
  delay: (i % 6) * 0.45,
  duration: 7 + (i % 4) * 1.6,
  size: 44 + (i % 3) * 14,
  drift: i % 2 === 0 ? 26 : -22,
}));

function Balloons() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {BALLOONS.map((b, i) => (
        <motion.div
          key={i}
          className="absolute bottom-0"
          style={{ left: `${b.left}%` }}
          initial={{ y: "22vh", opacity: 0 }}
          animate={{ y: "-115vh", x: [0, b.drift, 0], opacity: [0, 1, 1, 0.9] }}
          transition={{
            duration: b.duration,
            delay: b.delay,
            repeat: Infinity,
            ease: "linear",
            x: { duration: b.duration / 2, repeat: Infinity, repeatType: "reverse", ease: "easeInOut" },
          }}
        >
          <div
            className="rounded-[50%] shadow-lg"
            style={{
              width: b.size,
              height: b.size * 1.18,
              background: `radial-gradient(circle at 32% 28%, #ffffff55, ${b.color} 55%)`,
            }}
          />
          {/* The string, so the balloon hangs rather than floats as a blob. */}
          <div
            className="mx-auto h-16 w-px"
            style={{ background: `linear-gradient(to bottom, ${b.color}, transparent)` }}
          />
        </motion.div>
      ))}
    </div>
  );
}

const TITLE = "HAPPY BIRTHDAY";

export function BirthdayOverlay({
  userId,
  name,
  turningAge,
}: {
  userId: string;
  name: string;
  turningAge: number | null;
}) {
  const [open, setOpen] = React.useState(false);
  const year = new Date().getFullYear();
  const firstName = name.trim().split(/\s+/)[0] || name;

  // Mounted-only, so the server never renders a party the browser might
  // immediately take down as already seen.
  React.useEffect(() => {
    if (!alreadySeen(userId, year)) setOpen(true);
  }, [userId, year]);

  const close = React.useCallback(() => {
    markSeen(userId, year);
    setOpen(false);
  }, [userId, year]);

  React.useEffect(() => {
    if (!open) return;

    let cancelled = false;
    const timers: ReturnType<typeof setTimeout>[] = [];

    import("canvas-confetti")
      .then(({ default: confetti }) => {
        if (cancelled) return;
        // Three waves from alternating corners, so it keeps going long
        // enough to read as a celebration rather than a single pop.
        const wave = (originX: number, angle: number) =>
          confetti({
            particleCount: 90,
            spread: 78,
            startVelocity: 52,
            origin: { x: originX, y: 0.75 },
            angle,
            colors: CONFETTI_COLORS,
            scalar: 1.05,
            disableForReducedMotion: true,
          });

        wave(0.1, 60);
        wave(0.9, 120);
        [700, 1500, 2600].forEach((ms, i) => {
          timers.push(
            setTimeout(() => {
              if (cancelled) return;
              wave(i % 2 === 0 ? 0.5 : 0.15, i % 2 === 0 ? 90 : 65);
              wave(i % 2 === 0 ? 0.5 : 0.85, i % 2 === 0 ? 90 : 115);
            }, ms),
          );
        });
      })
      .catch(() => {
        /* no confetti is survivable; the overlay still celebrates */
      });

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);

    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
      window.removeEventListener("keydown", onKey);
    };
  }, [open, close]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={`Happy birthday, ${firstName}`}
          className="fixed inset-0 z-200 flex flex-col items-center justify-center overflow-hidden bg-ax-ink/95 px-4 text-center backdrop-blur-md"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div aria-hidden className="ax-stripes-diagonal absolute inset-0 text-white/[0.05]" />
          <Balloons />

          <div className="relative flex flex-col items-center">
            <motion.div
              initial={{ scale: 0, rotate: -35 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: "spring", stiffness: 190, damping: 12 }}
              className="mb-5 flex size-20 items-center justify-center border-2 border-ax-yellow bg-ax-yellow/15"
            >
              <Cake className="size-10 text-ax-yellow" />
            </motion.div>

            {/* Letter by letter, so the title lands like a chant. */}
            <h2 className="flex flex-wrap justify-center font-display text-3xl font-extrabold uppercase tracking-tight text-white sm:text-4xl">
              <span className="sr-only">{TITLE}</span>
              {TITLE.split("").map((ch, i) => (
                <motion.span
                  key={i}
                  aria-hidden
                  initial={{ opacity: 0, y: 26, rotate: -12 }}
                  animate={{ opacity: 1, y: 0, rotate: 0 }}
                  transition={{
                    delay: 0.25 + i * 0.035,
                    type: "spring",
                    stiffness: 320,
                    damping: 16,
                  }}
                  className={ch === " " ? "w-3" : undefined}
                >
                  {ch === " " ? " " : ch}
                </motion.span>
              ))}
            </h2>

            <motion.p
              initial={{ opacity: 0, scale: 0.72 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.75, type: "spring", stiffness: 170, damping: 13 }}
              className="mt-2 font-display text-6xl font-extrabold leading-[0.95] text-ax-yellow sm:text-8xl"
            >
              {firstName.toUpperCase()}
            </motion.p>

            {turningAge !== null && (
              <motion.p
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1 }}
                className="ax-label mt-5 border-2 border-white/25 px-4 py-2 text-[11px] text-white"
              >
                {turningAge} today
              </motion.p>
            )}

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1.15 }}
              className="mt-6 max-w-sm text-sm leading-relaxed text-white/70"
            >
              Another year of lining up. The whole club is glad you did —
              now go and earn some XP on it.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.3 }}
              className="mt-7"
            >
              <Button
                variant="spark"
                size="lg"
                onClick={close}
                icon={<PartyPopper className="size-5" />}
              >
                Thanks — let&rsquo;s go
              </Button>
            </motion.div>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1.5 }}
              className="ax-label mt-7 text-[10px] text-white/35"
            >
              {CLUB.name} · {CLUB.subTagline}
            </motion.p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
