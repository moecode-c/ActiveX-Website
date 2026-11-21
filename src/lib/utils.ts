import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function slugify(input: string) {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 80);
}

export function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0] ?? "")
    .join("")
    .toUpperCase();
}

export function formatDate(d: Date | string, withTime = false) {
  const date = typeof d === "string" ? new Date(d) : d;
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  });
}

export function formatTime(d: Date | string) {
  const date = typeof d === "string" ? new Date(d) : d;
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}

export function relativeTime(d: Date | string) {
  const date = typeof d === "string" ? new Date(d) : d;
  const diff = date.getTime() - Date.now();
  const abs = Math.abs(diff);
  const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ["year", 31536000000],
    ["month", 2592000000],
    ["week", 604800000],
    ["day", 86400000],
    ["hour", 3600000],
    ["minute", 60000],
  ];
  for (const [unit, ms] of units) {
    if (abs >= ms) return rtf.format(Math.round(diff / ms), unit);
  }
  return "just now";
}

/** Egypt week: Saturday → Friday. Returns the Saturday that starts the week. */
export function weekStart(d: Date = new Date()) {
  const date = new Date(d);
  date.setHours(0, 0, 0, 0);
  const day = date.getDay(); // 0 Sun … 6 Sat
  const diff = (day + 1) % 7; // Sat -> 0, Sun -> 1, ... Fri -> 6
  date.setDate(date.getDate() - diff);
  return date;
}

export function weekKey(d: Date = new Date()) {
  const start = weekStart(d);
  return `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, "0")}-${String(
    start.getDate(),
  ).padStart(2, "0")}`;
}

export function pct(part: number, total: number) {
  if (!total) return 0;
  return Math.round((part / total) * 100);
}

export function compactNumber(n: number) {
  return new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(n);
}

export function randomCode(len = 6) {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < len; i++) out += alphabet[Math.floor(Math.random() * alphabet.length)];
  return out;
}

export function shuffle<T>(arr: T[], seed?: number): T[] {
  const a = [...arr];
  let rnd = () => Math.random();
  if (seed !== undefined) {
    let s = seed;
    rnd = () => {
      s = (s * 1664525 + 1013904223) % 4294967296;
      return s / 4294967296;
    };
  }
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function plural(n: number, one: string, many = `${one}s`) {
  return `${n} ${n === 1 ? one : many}`;
}

/* ── Birthdays ────────────────────────────────────────────────
   A birthday is a calendar date, not an instant. The form submits a plain
   "YYYY-MM-DD", which parses to midnight UTC, so the UTC parts of the stored
   value are the day the member actually typed. "Today" is read from the
   club's own clock, the same way every other date in the app is. */

function isLeapYear(year: number) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/** Month (0-11) and day of the month, as entered. */
export function birthdayParts(dob: Date | string | null | undefined) {
  if (!dob) return null;
  const d = typeof dob === "string" ? new Date(dob) : dob;
  if (Number.isNaN(d.getTime())) return null;
  return { month: d.getUTCMonth(), day: d.getUTCDate(), year: d.getUTCFullYear() };
}

/**
 * Whether today is the member's birthday. Someone born on 29 February is
 * celebrated on the 28th in a common year rather than skipped for three years
 * at a time.
 */
export function isBirthdayToday(
  dob: Date | string | null | undefined,
  today: Date = new Date(),
): boolean {
  const parts = birthdayParts(dob);
  if (!parts) return false;

  const bornOnLeapDay = parts.month === 1 && parts.day === 29;
  if (bornOnLeapDay && !isLeapYear(today.getFullYear())) {
    return today.getMonth() === 1 && today.getDate() === 28;
  }
  return today.getMonth() === parts.month && today.getDate() === parts.day;
}

/** The age they reach today, or null when the birth year is not known. */
export function ageTurningToday(
  dob: Date | string | null | undefined,
  today: Date = new Date(),
): number | null {
  const parts = birthdayParts(dob);
  if (!parts || !parts.year) return null;
  const age = today.getFullYear() - parts.year;
  return age > 0 && age < 120 ? age : null;
}

/* ── Brand colours as text ────────────────────────────────────
   The department, event-type, rarity and level colours are mid-tones: bright
   enough to fill a bar, too light to read as small text on paper and too
   dark on navy. These pull them toward whatever the theme's text colour is,
   just far enough to clear WCAG AA (4.5:1) for every colour in the palette,
   in both themes. Checked numerically against all of them; the worst case is
   the yellow at 5.1:1. Only for text on the page surface: on a dark hero
   panel, `var(--text)` is the wrong direction. */

/** A brand colour, as readable text on the page background. */
export function readableColor(color: string) {
  return `color-mix(in oklab, ${color} 45%, var(--text))`;
}

/** A brand colour, deep enough to put white text on (≥ 4.8:1). */
export function deepColor(color: string) {
  return `color-mix(in oklab, ${color} 75%, #0b1033)`;
}
