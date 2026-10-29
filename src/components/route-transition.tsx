"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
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
const COVER_MS = 420;
const MIN_HOLD_MS = 240;
/** If a navigation never lands, never trap the viewer behind the overlay. */
const SAFETY_MS = 4000;

type Phase = "idle" | "covering" | "revealing";

export function RouteTransition() {
  const pathname = usePathname();
  const reduced = useReducedMotion();

  const [phase, setPhase] = React.useState<Phase>("idle");
  const coveredAt = React.useRef(0);
  const pendingPath = React.useRef<string | null>(null);
  const timers = React.useRef<ReturnType<typeof setTimeout>[]>([]);

  const clearTimers = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };

  const reveal = React.useCallback(() => {
    clearTimers();
    pendingPath.current = null;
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

      pendingPath.current = url.pathname;
      coveredAt.current = Date.now() + COVER_MS;
      setPhase("covering");

      clearTimers();
      timers.current.push(
        setTimeout(() => {
          if (pendingPath.current) reveal();
        }, SAFETY_MS),
      );
    };

    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, [reduced, reveal]);

  /* The new route committed — uncover, once the cover has finished drawing. */
  React.useEffect(() => {
    if (phase !== "covering") return;
    if (pendingPath.current && pendingPath.current !== pathname) return;

    const wait = Math.max(0, coveredAt.current + MIN_HOLD_MS - Date.now());
    const id = setTimeout(reveal, wait);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, phase]);

  React.useEffect(() => clearTimers, []);

  if (reduced) return null;

  const covering = phase === "covering";

  return (
    <AnimatePresence>
      {phase !== "idle" && (
        <div
          className="pointer-events-none fixed inset-0 z-200 flex"
          aria-hidden
          data-route-transition
        >
          {Array.from({ length: COLUMNS }, (_, i) => (
            <motion.div
              key={i}
              className="h-full flex-1 bg-ax-ink"
              initial={{ scaleY: 0 }}
              animate={{ scaleY: covering ? 1 : 0 }}
              exit={{ scaleY: 0 }}
              style={{ originY: covering ? 1 : 0 }}
              transition={{
                duration: COVER_MS / 1000,
                delay: (covering ? i : COLUMNS - 1 - i) * 0.045,
                ease: covering ? [0.75, 0, 0.25, 1] : [0.75, 0, 0.25, 1],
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
      )}
    </AnimatePresence>
  );
}
