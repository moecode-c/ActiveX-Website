"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { BoltMark } from "@/components/brand";
import { CLUB } from "@/lib/constants";

/* ──────────────────────────────────────────────────────────────
   Stadium shutters.

   The App Router gives no router events, so navigation start is
   picked up from the link click and completion from the pathname
   changing. Six navy columns stagger in to cover, then stagger out
   to reveal the new page.
   ────────────────────────────────────────────────────────────── */

const COLUMNS = 6;
/** Long enough to read as deliberate, short enough not to be in the way. */
const COVER_MS = 320;
const MIN_HOLD_MS = 120;
/**
 * A navigation can be answered with a redirect back to the page it started
 * on, so the pathname never changes. Once the router's request for the
 * target has come back, give it this long to commit somewhere else before
 * deciding it has stayed put.
 */
const SETTLE_MS = 350;
/**
 * The route commits before its data arrives — every page here has a
 * `loading.tsx`, so the pathname changes while a skeleton is what is actually
 * on screen. Opening the shutters then reads as the transition finishing onto
 * a page that isn't there, so wait this long for the real content before
 * giving up and handing over to the skeleton.
 */
const CONTENT_WAIT_MS = 2200;
/**
 * Only for a navigation that never lands at all. It has to outlast a slow
 * one — a cold dev compile, a dynamic page behind a slow query — because
 * dropping the cover early puts the viewer back on the page they just left,
 * which reads as the transition finishing and going nowhere. The bolt and
 * the bar keep moving the whole time, so a long cover still reads as work
 * in progress rather than a freeze.
 */
const SAFETY_MS = 12000;

type Phase = "idle" | "covering" | "revealing";

export function RouteTransition() {
  const pathname = usePathname();
  const reduced = useReducedMotion();

  const [phase, setPhase] = React.useState<Phase>("idle");
  const coveredAt = React.useRef(0);
  /**
   * Where the navigation started, not where it was aimed.
   *
   * A redirect lands somewhere other than the href that was clicked — a
   * signed-in visitor tapping "Join" ends up on the dashboard — so waiting
   * for the target path to arrive waits for something that never comes. Any
   * path other than the one we left counts as having landed.
   */
  const leftFrom = React.useRef<string | null>(null);
  const timers = React.useRef<ReturnType<typeof setTimeout>[]>([]);
  const fetchWatch = React.useRef<PerformanceObserver | null>(null);

  const clearTimers = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    fetchWatch.current?.disconnect();
    fetchWatch.current = null;
  };

  const reveal = React.useCallback(() => {
    clearTimers();
    leftFrom.current = null;
    setPhase("revealing");
    timers.current.push(setTimeout(() => setPhase("idle"), COVER_MS + COLUMNS * 45));
  }, []);

  /* Start on a click that will actually navigate. */
  React.useEffect(() => {
    if (reduced) return;

    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

      const anchor = (e.target as HTMLElement | null)?.closest("a");
      if (!anchor) return;
      if (anchor.hasAttribute("download")) return;
      if (anchor.target && anchor.target !== "_self") return;

      const href = anchor.getAttribute("href");
      if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) {
        return;
      }

      let url: URL;
      try {
        url = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }
      // External links leave the app; same-page links never fire a change.
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname) return;

      leftFrom.current = window.location.pathname;
      coveredAt.current = Date.now() + COVER_MS;
      setPhase("covering");

      clearTimers();
      timers.current.push(setTimeout(reveal, SAFETY_MS));

      // The router fetches the target's payload with an `_rsc` query. When
      // that answer is in and we are still where we started, it was a
      // redirect home — nothing else is coming, so stop waiting for it.
      if (typeof PerformanceObserver === "undefined") return;
      const clickedAt = performance.now();
      const watch = new PerformanceObserver((list) => {
        const answered = list.getEntries().some((entry) => {
          if (entry.startTime < clickedAt || !entry.name.includes("_rsc=")) return false;
          try {
            return new URL(entry.name).pathname === url.pathname;
          } catch {
            return false;
          }
        });
        if (!answered) return;
        timers.current.push(
          setTimeout(() => {
            if (leftFrom.current !== null && window.location.pathname === leftFrom.current) {
              reveal();
            }
          }, SETTLE_MS),
        );
      });
      try {
        watch.observe({ type: "resource" });
        fetchWatch.current = watch;
      } catch {
        // Resource timing unavailable — the safety timer still covers it.
      }
    };

    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, [reduced, reveal]);

  /* The new route committed — uncover once it has something to show. */
  React.useEffect(() => {
    if (phase !== "covering") return;
    // Still standing where we started, so the navigation has not landed yet.
    if (leftFrom.current !== null && pathname === leftFrom.current) return;

    let observer: MutationObserver | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let handedOver = false;

    const skeletonUp = () => Boolean(document.querySelector("[data-skel]"));

    /** Open, but never before the shutters have finished closing. */
    const open = () => {
      if (handedOver) return;
      handedOver = true;
      observer?.disconnect();
      if (timer) clearTimeout(timer);
      timer = setTimeout(reveal, Math.max(0, coveredAt.current + MIN_HOLD_MS - Date.now()));
    };

    if (skeletonUp()) {
      // Watch for the fallback being swapped out for the real thing.
      observer = new MutationObserver(() => {
        if (!skeletonUp()) open();
      });
      observer.observe(document.body, { childList: true, subtree: true });
      timer = setTimeout(open, CONTENT_WAIT_MS);
    } else {
      open();
    }

    return () => {
      observer?.disconnect();
      if (timer) clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, phase]);

  React.useEffect(() => clearTimers, []);

  if (reduced || phase === "idle") return null;

  const covering = phase === "covering";

  /*
   * No AnimatePresence, and no exit animation.
   *
   * The reveal is already an animation: the columns are driven back down by
   * `animate` while the phase is "revealing", and the phase only turns "idle"
   * once that has had time to finish. Wrapping it in an exit that also asked
   * for scaleY: 0 asked the library to animate a value to the value it already
   * held, which never reported itself done — so the overlay stayed mounted
   * over every page for the rest of the visit. Leaving on the phase alone is
   * both simpler and final.
   */
  return (
    <div className="pointer-events-none fixed inset-0 z-200 flex" aria-hidden data-route-transition>
      {Array.from({ length: COLUMNS }, (_, i) => (
        <motion.div
          key={i}
          className="h-full flex-1 bg-ax-ink"
          initial={{ scaleY: 0 }}
          animate={{ scaleY: covering ? 1 : 0 }}
          style={{ originY: covering ? 1 : 0 }}
          transition={{
            duration: COVER_MS / 1000,
            delay: (covering ? i : COLUMNS - 1 - i) * 0.045,
            ease: [0.75, 0, 0.25, 1],
          }}
        />
      ))}

      {/* Mark sits above the shutters while they're closed */}
      <motion.div
        className="absolute inset-0 flex flex-col items-center justify-center gap-5"
        initial={{ opacity: 0 }}
        animate={{ opacity: covering ? 1 : 0 }}
        transition={{ duration: 0.2, delay: covering ? 0.25 : 0 }}
      >
        <motion.div
          animate={{ y: [0, -10, 0] }}
          transition={{ duration: 1.1, repeat: Infinity, ease: "easeInOut" }}
        >
          <BoltMark size={64} plate={false} />
        </motion.div>

        <div className="h-1 w-40 overflow-hidden bg-white/15">
          <motion.div
            className="h-full w-1/3 bg-ax-yellow"
            animate={{ x: ["-100%", "300%"] }}
            transition={{ duration: 0.9, repeat: Infinity, ease: "easeInOut" }}
          />
        </div>

        <p className="ax-label text-[10px] text-white/50">{CLUB.subTagline}</p>
      </motion.div>
    </div>
  );
}
