"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { CLUB } from "@/lib/constants";

/* ──────────────────────────────────────────────────────────────
   Placeholder brand marks.
   Swap the SVG bodies for the real logo files when they arrive —
   every consumer imports from here, so nothing else needs editing.
   ────────────────────────────────────────────────────────────── */

export function BoltMark({
  size = 32,
  className,
  animated = false,
}: {
  size?: number;
  className?: string;
  animated?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      className={cn("shrink-0", className)}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="ax-bolt-grad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FED501" />
          <stop offset="100%" stopColor="#FFB800" />
        </linearGradient>
      </defs>
      {/* A */}
      <path
        d="M6 54 L20 10 L30 10 L44 54 L34 54 L31 44 L19 44 L16 54 Z M21.5 36 L28.5 36 L25 24 Z"
        fill="currentColor"
      />
      {/* X */}
      <path
        d="M38 10 L46 10 L52 22 L58 10 L64 10 L55 28 L64 46 L56 46 L50 34 L44 46 L36 46 L45 28 Z"
        fill="currentColor"
        opacity={0.92}
        transform="translate(-6 4) scale(0.92)"
      />
      {/* Lightning bolt */}
      <path
        d="M34 4 L18 34 L28 34 L22 60 L44 28 L33 28 L41 4 Z"
        fill="url(#ax-bolt-grad)"
        stroke="#FED501"
        strokeWidth={animated ? 1.5 : 0}
        strokeDasharray={animated ? 1200 : undefined}
        style={animated ? { animation: "var(--animate-bolt-draw)" } : undefined}
      />
    </svg>
  );
}

export function Logo({
  size = 30,
  showText = true,
  className,
  animated = false,
}: {
  size?: number;
  showText?: boolean;
  className?: string;
  animated?: boolean;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <BoltMark size={size} animated={animated} className="text-ax-blue dark:text-white" />
      {showText && (
        <span
          className="font-display font-extrabold tracking-tight leading-none"
          style={{ fontSize: size * 0.72 }}
        >
          Active<span className="text-ax-yellow">X</span>
        </span>
      )}
    </span>
  );
}

/**
 * Each character is placed and rotated individually rather than flowed along a
 * <textPath>, so the orientation is explicit instead of depending on how the
 * renderer walks the arc.
 *
 * `place` is "top" (letters upright, heads pointing outward) or "bottom"
 * (letters upright, heads pointing toward the centre), both reading left to
 * right.
 */
const round = (n: number) => Math.round(n * 1000) / 1000;

function ArcText({
  text,
  radius,
  place,
  fontSize = 13.5,
  spread = 150,
  fill = "#203FD7",
}: {
  text: string;
  radius: number;
  place: "top" | "bottom";
  fontSize?: number;
  spread?: number;
  fill?: string;
}) {
  const chars = [...text];
  const step = chars.length > 1 ? spread / (chars.length - 1) : 0;
  // Screen parametrisation: P(a) = (100 + r·cos a, 100 + r·sin a), y grows down,
  // so 270° is the top of the circle and 90° is the bottom.
  const centre = place === "top" ? 270 : 90;
  const start = place === "top" ? centre - spread / 2 : centre + spread / 2;

  return (
    <g
      fill={fill}
      fontSize={fontSize}
      fontWeight={700}
      style={{ fontFamily: "var(--font-display), sans-serif" }}
    >
      {chars.map((ch, i) => {
        const angle = place === "top" ? start + i * step : start - i * step;
        const rad = (angle * Math.PI) / 180;
        // Rounded so the server and the browser serialise the same string —
        // raw trig output differs in the last digit and breaks hydration.
        const x = round(100 + radius * Math.cos(rad));
        const y = round(100 + radius * Math.sin(rad));
        const rotation = round(place === "top" ? angle + 90 : angle - 90);
        return (
          <text
            key={`${ch}-${i}`}
            x={x}
            y={y}
            textAnchor="middle"
            dominantBaseline="middle"
            transform={`rotate(${rotation} ${x} ${y})`}
          >
            {ch === " " ? " " : ch}
          </text>
        );
      })}
    </g>
  );
}

/** The circular "You didn't QUIT. You paused." stamp. */
export function Stamp({
  size = 160,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 200 200"
      width={size}
      height={size}
      className={cn("shrink-0", className)}
      role="img"
      aria-label={`${CLUB.tagline} ${CLUB.subTagline}`}
    >
      <circle cx="100" cy="100" r="94" fill="none" stroke="#203FD7" strokeWidth="3" />
      <circle cx="100" cy="100" r="88" fill="none" stroke="#203FD7" strokeWidth="1.2" />
      <circle
        cx="100"
        cy="100"
        r="82"
        fill="none"
        stroke="#203FD7"
        strokeWidth="5"
        strokeDasharray="5 4"
      />
      <circle cx="100" cy="100" r="56" fill="none" stroke="#203FD7" strokeWidth="2" />

      <ArcText text={CLUB.tagline} radius={70} place="top" spread={168} />
      <ArcText text={CLUB.subTagline} radius={69} place="bottom" spread={86} />

      <g transform="translate(70 70) scale(0.82)">
        <BoltMarkRaw />
      </g>
    </svg>
  );
}

function BoltMarkRaw() {
  return (
    <>
      <path
        d="M0 56 L13 14 L23 14 L36 56 L27 56 L24 47 L13 47 L10 56 Z M15 40 L22 40 L18.5 29 Z"
        fill="#203FD7"
      />
      <path
        d="M30 14 L38 14 L44 25 L50 14 L58 14 L49 31 L58 48 L50 48 L44 37 L38 48 L30 48 L39 31 Z"
        fill="#203FD7"
      />
      <path d="M31 6 L17 34 L26 34 L21 62 L42 30 L32 30 L39 6 Z" fill="#FED501" />
    </>
  );
}

/* ── Level ring ────────────────────────────────────────────── */

export function LevelRing({
  progress,
  size = 96,
  stroke = 7,
  color = "#FED501",
  children,
  className,
}: {
  progress: number;
  size?: number;
  stroke?: number;
  color?: string;
  children?: React.ReactNode;
  className?: string;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c - (Math.max(0, Math.min(100, progress)) / 100) * c;

  return (
    <div className={cn("relative inline-flex items-center justify-center", className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--border)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 1.1s cubic-bezier(0.16,1,0.3,1)" }}
        />
      </svg>
      <span className="absolute inset-0 flex flex-col items-center justify-center">{children}</span>
    </div>
  );
}

/* ── Streak flame ──────────────────────────────────────────── */

export function Flame({ weeks, size = 28 }: { weeks: number; size?: number }) {
  const intensity = Math.min(1, weeks / 12);
  const outer = weeks === 0 ? "#9AA3B8" : `color-mix(in srgb, #FF4D2D ${40 + intensity * 60}%, #FED501)`;
  return (
    <span
      className="inline-flex items-center justify-center"
      style={{ animation: weeks > 0 ? "var(--animate-flame)" : undefined }}
      aria-hidden="true"
    >
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <path
          d="M12 2c1.5 3.5-.5 5 1 7.5C14.5 7 16 6 16 6s.5 2.5 2 4.5c1.2 1.6 1.5 3 1.5 4C19.5 18.6 16.1 22 12 22s-7.5-3.4-7.5-7.5c0-2.2 1-4 2.5-5.5C8.8 7.2 11.2 5.5 12 2z"
          fill={outer}
        />
        {weeks > 0 && (
          <path
            d="M12 11c1 2-.3 3 .7 4.4.9-1.3 1.6-1.9 1.6-1.9s.3 1.3 1 2.3c.5.8.7 1.5.7 2 0 2-1.8 3.6-4 3.6s-4-1.6-4-3.6c0-1.1.5-2 1.3-2.7C10.6 13.9 11.6 12.4 12 11z"
            fill="#FFE34D"
          />
        )}
      </svg>
    </span>
  );
}

/* ── Hero particle field ───────────────────────────────────── */

export function ParticleField({ className }: { className?: string }) {
  const ref = React.useRef<HTMLCanvasElement>(null);

  React.useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let w = 0;
    let h = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pointer = { x: -9999, y: -9999 };

    type P = { x: number; y: number; vx: number; vy: number; r: number; c: string };
    let particles: P[] = [];

    const resize = () => {
      const rect = canvas.parentElement?.getBoundingClientRect();
      w = rect?.width ?? window.innerWidth;
      h = rect?.height ?? 480;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = Math.min(70, Math.round((w * h) / 16000));
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.28,
        vy: (Math.random() - 0.5) * 0.28,
        r: Math.random() * 1.9 + 0.7,
        c: Math.random() > 0.72 ? "#FED501" : "#203FD7",
      }));
    };

    resize();
    const ro = new ResizeObserver(resize);
    if (canvas.parentElement) ro.observe(canvas.parentElement);

    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      pointer.x = e.clientX - r.left;
      pointer.y = e.clientY - r.top;
    };
    const onLeave = () => {
      pointer.x = -9999;
      pointer.y = -9999;
    };
    canvas.parentElement?.addEventListener("pointermove", onMove);
    canvas.parentElement?.addEventListener("pointerleave", onLeave);

    let raf = 0;
    const draw = () => {
      ctx.clearRect(0, 0, w, h);

      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0 || p.x > w) p.vx *= -1;
        if (p.y < 0 || p.y > h) p.vy *= -1;

        const dx = p.x - pointer.x;
        const dy = p.y - pointer.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 110) {
          const force = (110 - dist) / 110;
          p.x += (dx / (dist || 1)) * force * 2.2;
          p.y += (dy / (dist || 1)) * force * 2.2;
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.c;
        ctx.globalAlpha = 0.5;
        ctx.fill();
      }

      // Link nearby particles
      ctx.globalAlpha = 1;
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const a = particles[i];
          const b = particles[j];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < 108) {
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.strokeStyle = `rgba(32, 63, 215, ${(1 - d / 108) * 0.16})`;
            ctx.lineWidth = 0.7;
            ctx.stroke();
          }
        }
      }

      raf = requestAnimationFrame(draw);
    };

    if (!reduced) raf = requestAnimationFrame(draw);
    else {
      // Static single frame
      for (const p of particles) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.c;
        ctx.globalAlpha = 0.4;
        ctx.fill();
      }
    }

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      canvas.parentElement?.removeEventListener("pointermove", onMove);
      canvas.parentElement?.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return <canvas ref={ref} className={cn("pointer-events-none absolute inset-0", className)} />;
}
