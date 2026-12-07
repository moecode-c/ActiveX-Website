"use client";

import * as React from "react";
import {
  motion,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { cn } from "@/lib/utils";
import { useReducedMotion } from "@/lib/use-reduced-motion";

/* ──────────────────────────────────────────────────────────────
   Motion pieces that carry the brand rather than decorate it:
   a stadium ticker, poster headlines that assemble, a spotlight
   that tracks the cursor across dark panels.
   ────────────────────────────────────────────────────────────── */

/* ── Ticker ────────────────────────────────────────────────── */

export function Marquee({
  items,
  className,
  speed = "normal",
  reverse = false,
  separator = "✦",
}: {
  items: React.ReactNode[];
  className?: string;
  speed?: "normal" | "slow";
  reverse?: boolean;
  separator?: React.ReactNode;
}) {
  const reduced = useReducedMotion();
  // Rendered twice so the loop point is invisible at -50%.
  const run = [...items, ...items];

  return (
    <div className={cn("group relative flex overflow-hidden", className)}>
      <div
        className="flex shrink-0 items-center"
        style={{
          animation: reduced
            ? undefined
            : `marquee ${speed === "slow" ? "70s" : "38s"} linear infinite${reverse ? " reverse" : ""}`,
        }}
      >
        {run.map((item, i) => (
          <span key={i} className="flex shrink-0 items-center">
            <span className="px-6">{item}</span>
            <span aria-hidden className="opacity-40">
              {separator}
            </span>
          </span>
        ))}
      </div>
    </div>
  );
}

/** The hazard-stripe rule that separates major sections. */
export function HazardRule({ className, height = 10 }: { className?: string; height?: number }) {
  const reduced = useReducedMotion();
  return (
    <div
      aria-hidden
      className={cn("ax-hazard w-full", className)}
      style={{
        height,
        animation: reduced ? undefined : "var(--animate-stripe-slide)",
      }}
    />
  );
}

/* ── Poster headline ───────────────────────────────────────── */

/**
 * Splits a headline into words and lifts each one into place. Words, not
 * characters — character-splitting breaks screen readers and looks fussy at
 * poster sizes.
 */
export function PosterLine({
  children,
  delay = 0,
  className,
  stagger = 0.055,
}: {
  children: string;
  delay?: number;
  className?: string;
  stagger?: number;
}) {
  const reduced = useReducedMotion();
  const words = children.split(" ");

  if (reduced) return <span className={className}>{children}</span>;

  return (
    <span className={cn("inline-block", className)} aria-label={children}>
      {words.map((word, i) => (
        <span key={i} className="inline-block overflow-hidden align-bottom" aria-hidden>
          <motion.span
            className="inline-block"
            initial={{ y: "110%", rotate: 4 }}
            animate={{ y: 0, rotate: 0 }}
            transition={{
              delay: delay + i * stagger,
              duration: 0.85,
              ease: [0.16, 1, 0.3, 1],
            }}
          >
            {word}
            {i < words.length - 1 && " "}
          </motion.span>
        </span>
      ))}
    </span>
  );
}

/* ── Cursor spotlight ──────────────────────────────────────── */

/** A soft light that follows the pointer. Only worth it on dark panels. */
export function Spotlight({
  children,
  className,
  color = "rgba(254,213,1,0.16)",
  size = 420,
}: {
  children: React.ReactNode;
  className?: string;
  color?: string;
  size?: number;
}) {
  const reduced = useReducedMotion();
  const ref = React.useRef<HTMLDivElement>(null);
  const [on, setOn] = React.useState(false);
  const x = useMotionValue(-9999);
  const y = useMotionValue(-9999);
  const sx = useSpring(x, { stiffness: 180, damping: 26 });
  const sy = useSpring(y, { stiffness: 180, damping: 26 });

  const background = useTransform(
    [sx, sy],
    ([mx, my]) => `radial-gradient(${size}px circle at ${mx}px ${my}px, ${color}, transparent 70%)`,
  );

  return (
    <div
      ref={ref}
      className={cn("relative", className)}
      onPointerMove={(e) => {
        if (reduced) return;
        const r = e.currentTarget.getBoundingClientRect();
        x.set(e.clientX - r.left);
        y.set(e.clientY - r.top);
        if (!on) setOn(true);
      }}
      onPointerLeave={() => setOn(false)}
    >
      {!reduced && (
        <motion.span
          aria-hidden
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{ background, opacity: on ? 1 : 0 }}
        />
      )}
      {children}
    </div>
  );
}

/* ── Scroll progress ───────────────────────────────────────── */

export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 260, damping: 40, restDelta: 0.001 });

  return (
    <motion.div
      aria-hidden
      className="fixed inset-x-0 top-0 z-100 h-1 origin-left bg-ax-yellow"
      style={{ scaleX }}
    />
  );
}

/* ── Parallax ──────────────────────────────────────────────── */

export function Parallax({
  children,
  distance = 60,
  className,
}: {
  children: React.ReactNode;
  distance?: number;
  className?: string;
}) {
  const reduced = useReducedMotion();
  const ref = React.useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const y = useTransform(scrollYProgress, [0, 1], [distance, -distance]);

  return (
    <div ref={ref} className={className}>
      <motion.div style={{ y: reduced ? 0 : y }}>{children}</motion.div>
    </div>
  );
}

/* ── Section heading ───────────────────────────────────────── */

/**
 * A match-programme heading: index number, rule, kicker, then the title
 * set large. Gives every section the same strong anchor.
 */
export function SectionHeading({
  index,
  kicker,
  title,
  description,
  action,
  tone = "ink",
  className,
}: {
  index?: string;
  kicker?: string;
  title: React.ReactNode;
  description?: string;
  action?: React.ReactNode;
  tone?: "ink" | "paper";
  className?: string;
}) {
  const muted = tone === "paper" ? "text-white/55" : "text-[var(--text-muted)]";
  const rule = tone === "paper" ? "bg-white/25" : "bg-[var(--border)]";

  return (
    <div className={cn("mb-10", className)}>
      <div className="flex items-center gap-3">
        {index && (
          <span
            className={cn(
              "ax-label text-[11px]",
              // yellow only reads on a dark ground
              tone === "paper" ? "text-ax-yellow" : "text-ax-blue dark:text-ax-yellow",
            )}
          >
            {index}
          </span>
        )}
        {kicker && <span className={cn("ax-label text-[11px]", muted)}>{kicker}</span>}
        <span className={cn("h-0.5 flex-1", rule)} />
      </div>

      <div className="mt-4 flex flex-wrap items-end justify-between gap-5">
        <div>
          <h2 className="font-display text-4xl leading-[0.9] sm:text-5xl lg:text-6xl">{title}</h2>
          {description && (
            <p className={cn("mt-4 max-w-lg text-base leading-relaxed", muted)}>{description}</p>
          )}
        </div>
        {action}
      </div>
    </div>
  );
}

/* ── Odometer-style figure ─────────────────────────────────── */

/** Big scoreboard number that counts up once it scrolls into view. */
export function Score({
  to,
  suffix = "",
  prefix = "",
  duration = 1.8,
  className,
}: {
  to: number;
  suffix?: string;
  prefix?: string;
  duration?: number;
  className?: string;
}) {
  const reduced = useReducedMotion();
  const ref = React.useRef<HTMLSpanElement>(null);
  const [n, setN] = React.useState(reduced ? to : 0);
  const started = React.useRef(false);

  React.useEffect(() => {
    const el = ref.current;
    if (!el || reduced) {
      setN(to);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting || started.current) return;
        started.current = true;
        const start = performance.now();
        const tick = (now: number) => {
          const t = Math.min(1, (now - start) / (duration * 1000));
          setN(Math.round(to * (1 - Math.pow(1 - t, 4))));
          if (t < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      },
      { threshold: 0.3 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [to, duration, reduced]);

  return (
    <span ref={ref} className={cn("ax-figure", className)}>
      {prefix}
      {n.toLocaleString("en")}
      {suffix}
    </span>
  );
}
