"use client";

import * as React from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";
import { CLUB } from "@/lib/constants";

/* ──────────────────────────────────────────────────────────────
   Placeholder brand marks.
   Swap the SVG bodies for the real logo files when they arrive —
   every consumer imports from here, so nothing else needs editing.
   ────────────────────────────────────────────────────────────── */

/* ──────────────────────────────────────────────────────────────
   The real ActiveX marks, cropped to their artwork bounds.

   Two colourways with opposite needs:
   - the monogram is a white A with a yellow bolt and X, so it only
     reads on a dark surface and gets a navy tile;
   - the stamp is navy and gold, so it only reads on a light surface
     and gets a white disc wherever the background is dark.
   ────────────────────────────────────────────────────────────── */

const MARK_SRC = "/brand/activex-mark.png";
const STAMP_SRC = "/brand/activex-stamp.png";

const MARK_RATIO = 349 / 269;
const STAMP_RATIO = 485 / 423;

/**
 * The A-bolt-X monogram.
 * `plate` puts it on the navy tile it needs to be legible; pass false only
 * when the surface behind it is already dark.
 */
export function BoltMark({
  size = 32,
  className,
  plate = true,
  priority = false,
}: {
  size?: number;
  className?: string;
  plate?: boolean;
  priority?: boolean;
}) {
  const img = (
    <Image
      src={MARK_SRC}
      alt=""
      width={Math.round(size * MARK_RATIO)}
      height={size}
      priority={priority}
      className="h-full w-auto object-contain"
      style={{ height: plate ? size * 0.62 : size }}
    />
  );

  if (!plate) {
    return (
      <span className={cn("inline-flex shrink-0 items-center", className)} style={{ height: size }}>
        {img}
      </span>
    );
  }

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center overflow-hidden bg-ax-ink",
        className,
      )}
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.26,
      }}
    >
      {img}
    </span>
  );
}

export function Logo({
  size = 30,
  showText = true,
  className,
  plate = true,
  priority = false,
}: {
  size?: number;
  showText?: boolean;
  className?: string;
  plate?: boolean;
  priority?: boolean;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <BoltMark size={size} plate={plate} priority={priority} />
      {showText && (
        <span
          className="font-display font-extrabold leading-none tracking-tight"
          style={{ fontSize: size * 0.72 }}
        >
          Active<span className="text-ax-yellow">X</span>
        </span>
      )}
    </span>
  );
}

/**
 * The circular "You didn't QUIT. You paused." stamp.
 *
 * `plate` backs it with a white disc so the navy ink stays readable:
 * "dark" does that only in dark mode, for surfaces that follow the theme;
 * true does it always, for panels that are navy in both themes.
 */
export function Stamp({
  size = 160,
  className,
  plate = false,
}: {
  size?: number;
  className?: string;
  plate?: boolean | "dark";
}) {
  const img = (
    <Image
      src={STAMP_SRC}
      alt={`${CLUB.tagline} ${CLUB.subTagline}`}
      width={Math.round(size * STAMP_RATIO)}
      height={size}
      className="h-auto w-full object-contain"
    />
  );

  if (!plate) {
    return (
      <span className={cn("inline-block shrink-0", className)} style={{ width: size }}>
        {img}
      </span>
    );
  }

  // aspect-square keeps the disc a circle: the artwork is wider than it is
  // tall, so sizing the plate off the image alone gives an ellipse.
  return (
    <span
      className={cn(
        "inline-flex aspect-square shrink-0 items-center justify-center rounded-full",
        plate === "dark"
          ? "dark:bg-ax-paper dark:shadow-[0_0_0_2px_var(--color-ax-ink)]"
          : "bg-ax-paper shadow-[0_0_0_3px_var(--color-ax-ink)]",
        className,
      )}
      style={{ width: size }}
    >
      <span className="w-[84%]">{img}</span>
    </span>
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
