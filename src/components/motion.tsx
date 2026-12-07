"use client";

import * as React from "react";
import {
  motion,
  useInView,
  useMotionValue,
  useSpring,
  useTransform,
  type Variants,
} from "framer-motion";
import { cn } from "@/lib/utils";
import { useReducedMotion } from "@/lib/use-reduced-motion";

/* ── Reveal on scroll ──────────────────────────────────────── */

/**
 * Decides on mount whether an element should skip the scroll reveal.
 *
 * Anything already on screen — or already scrolled past — shows at once.
 * Relying on the observer alone leaves those stuck at opacity 0 when it
 * doesn't fire, which is how above-the-fold headings ended up invisible.
 */
function useVisibleOnMount(ref: React.RefObject<HTMLElement | null>) {
  const [immediate, setImmediate] = React.useState(false);

  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const check = () => {
      const r = el.getBoundingClientRect();
      const onScreen = r.top < window.innerHeight && r.bottom > 0;
      const passed = r.bottom <= 0;
      if (onScreen || passed) setImmediate(true);
    };
    check();
    // A second pass after layout settles catches late-loading fonts and images.
    const id = requestAnimationFrame(check);
    return () => cancelAnimationFrame(id);
  }, [ref]);

  return immediate;
}

export function Reveal({
  children,
  delay = 0,
  y = 18,
  className,
  once = true,
}: {
  children: React.ReactNode;
  delay?: number;
  y?: number;
  className?: string;
  once?: boolean;
}) {
  const reduced = useReducedMotion();
  const ref = React.useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once, margin: "-60px" });
  const immediate = useVisibleOnMount(ref);
  const show = inView || immediate;

  return (
    <motion.div
      ref={ref}
      data-reveal="" className={className}
      initial={reduced ? false : { opacity: 0, y }}
      animate={show ? { opacity: 1, y: 0 } : undefined}
      transition={{ duration: immediate ? 0 : 0.6, delay: immediate ? 0 : delay, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  );
}

/* ── Staggered list ────────────────────────────────────────── */

const staggerParent: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06, delayChildren: 0.05 } },
};
const staggerChild: Variants = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] } },
};

export function Stagger({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const reduced = useReducedMotion();
  const ref = React.useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const immediate = useVisibleOnMount(ref);
  return (
    <motion.div
      ref={ref}
      data-reveal="" className={className}
      variants={staggerParent}
      initial={reduced ? false : "hidden"}
      animate={inView || immediate ? "show" : undefined}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div variants={staggerChild} className={className}>
      {children}
    </motion.div>
  );
}

/* ── Counter roll-up ───────────────────────────────────────── */

export function Counter({
  to,
  from = 0,
  duration = 1.6,
  decimals = 0,
  suffix = "",
  prefix = "",
  className,
}: {
  to: number;
  from?: number;
  duration?: number;
  decimals?: number;
  suffix?: string;
  prefix?: string;
  className?: string;
}) {
  const reduced = useReducedMotion();
  const ref = React.useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const [display, setDisplay] = React.useState(reduced ? to : from);

  React.useEffect(() => {
    if (!inView || reduced) {
      setDisplay(to);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / (duration * 1000));
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(from + (to - from) * eased);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, to, from, duration, reduced]);

  return (
    <span ref={ref} className={cn("tabular-nums", className)}>
      {prefix}
      {display.toLocaleString("en", {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      })}
      {suffix}
    </span>
  );
}

/* ── 3D tilt card ──────────────────────────────────────────── */

export function Tilt({
  children,
  className,
  intensity = 10,
  glow = false,
}: {
  children: React.ReactNode;
  className?: string;
  intensity?: number;
  glow?: boolean;
}) {
  const reduced = useReducedMotion();
  const x = useMotionValue(0.5);
  const y = useMotionValue(0.5);
  const rx = useSpring(useTransform(y, [0, 1], [intensity, -intensity]), {
    stiffness: 220,
    damping: 22,
  });
  const ry = useSpring(useTransform(x, [0, 1], [-intensity, intensity]), {
    stiffness: 220,
    damping: 22,
  });

  if (reduced) return <div className={className}>{children}</div>;

  return (
    <motion.div
      className={cn("relative [transform-style:preserve-3d]", className)}
      style={{ rotateX: rx, rotateY: ry, perspective: 900 }}
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        x.set((e.clientX - r.left) / r.width);
        y.set((e.clientY - r.top) / r.height);
      }}
      onPointerLeave={() => {
        x.set(0.5);
        y.set(0.5);
      }}
      whileHover={glow ? { boxShadow: "var(--shadow-glow-yellow)" } : undefined}
    >
      {children}
    </motion.div>
  );
}

/* ── Magnetic button wrapper ───────────────────────────────── */

export function Magnetic({
  children,
  className,
  strength = 0.25,
}: {
  children: React.ReactNode;
  className?: string;
  strength?: number;
}) {
  const reduced = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 260, damping: 18 });
  const sy = useSpring(y, { stiffness: 260, damping: 18 });

  if (reduced) return <div className={className}>{children}</div>;

  return (
    <motion.div
      className={cn("inline-block", className)}
      style={{ x: sx, y: sy }}
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        x.set((e.clientX - (r.left + r.width / 2)) * strength);
        y.set((e.clientY - (r.top + r.height / 2)) * strength);
      }}
      onPointerLeave={() => {
        x.set(0);
        y.set(0);
      }}
    >
      {children}
    </motion.div>
  );
}

/* ── Countdown ─────────────────────────────────────────────── */

export function Countdown({
  to,
  className,
  compact = false,
  onComplete,
}: {
  to: string | Date;
  className?: string;
  compact?: boolean;
  onComplete?: () => void;
}) {
  const target = React.useMemo(() => new Date(to).getTime(), [to]);
  const [left, setLeft] = React.useState(() => Math.max(0, target - Date.now()));
  const fired = React.useRef(false);

  React.useEffect(() => {
    /* The server stamped its own Date.now() into the HTML, so by the time
       hydration runs that figure is already seconds stale. Correct it once
       straight away instead of waiting out the first interval. */
    const tick = () => {
      const next = Math.max(0, target - Date.now());
      setLeft(next);
      if (next === 0 && !fired.current) {
        fired.current = true;
        onComplete?.();
      }
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [target, onComplete]);

  const d = Math.floor(left / 86400000);
  const h = Math.floor((left % 86400000) / 3600000);
  const m = Math.floor((left % 3600000) / 60000);
  const s = Math.floor((left % 60000) / 1000);

  if (compact) {
    /* A clock read on the server never matches the one read a moment later
       during hydration, and React is right to say so. The figure is corrected
       on mount, so the warning is the only thing worth silencing here. */
    return (
      <span
        suppressHydrationWarning
        className={cn("tabular-nums font-display font-bold", className)}
      >
        {d > 0 ? `${d}d ` : ""}
        {String(h).padStart(2, "0")}:{String(m).padStart(2, "0")}:{String(s).padStart(2, "0")}
      </span>
    );
  }

  const parts = [
    { v: d, l: "days" },
    { v: h, l: "hrs" },
    { v: m, l: "min" },
    { v: s, l: "sec" },
  ];

  return (
    <div className={cn("flex gap-2", className)}>
      {parts.map((p) => (
        <div
          key={p.l}
          className="flex min-w-14 flex-col items-center border border-[var(--border)] bg-[var(--bg-subtle)] px-2.5 py-2"
        >
          <span
            suppressHydrationWarning
            className="font-display text-xl font-bold tabular-nums leading-none"
          >
            {String(p.v).padStart(2, "0")}
          </span>
          <span className="mt-1 text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
            {p.l}
          </span>
        </div>
      ))}
    </div>
  );
}

export { motion, useReducedMotion };
