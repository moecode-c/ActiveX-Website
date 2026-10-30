"use client";

import * as React from "react";
import {
  Award,
  Brain,
  CalendarCheck,
  CalendarDays,
  Camera,
  Crown,
  Flame,
  HeartHandshake,
  Medal,
  Megaphone,
  Moon,
  RotateCcw,
  Sparkles,
  Sunrise,
  Ticket,
  Trophy,
  Users,
  type LucideIcon as LucideIconType,
} from "lucide-react";

/* ──────────────────────────────────────────────────────────────
   An icon named by a string stored in the database — a badge or a
   department picks its own.

   Importing the whole of lucide to look the name up put every icon
   it ships, well over a thousand, into each public page that shows a
   card. The names the club actually uses are bundled here; anything
   else a board member types in is fetched on demand, with the award
   icon standing in until it lands.
   ────────────────────────────────────────────────────────────── */

const BUNDLED: Record<string, LucideIconType> = {
  Award,
  Brain,
  CalendarCheck,
  CalendarDays,
  Camera,
  Crown,
  Flame,
  HeartHandshake,
  Medal,
  Megaphone,
  Moon,
  RotateCcw,
  Sparkles,
  Sunrise,
  Ticket,
  Trophy,
  Users,
};

type IconProps = { className?: string };

const fetched = new Map<string, React.LazyExoticComponent<React.ComponentType<IconProps>>>();

function fetchIcon(name: string) {
  let icon = fetched.get(name);
  if (!icon) {
    icon = React.lazy(() =>
      import("lucide-react").then((all) => ({
        default:
          (all as unknown as Record<string, React.ComponentType<IconProps>>)[name] ?? Award,
      })),
    );
    fetched.set(name, icon);
  }
  return icon;
}

export function LucideIcon({ name, className }: { name: string; className?: string }) {
  const Bundled = BUNDLED[name];
  if (Bundled) return <Bundled className={className} />;

  const Fetched = fetchIcon(name);
  return (
    <React.Suspense fallback={<Award className={className} />}>
      <Fetched className={className} />
    </React.Suspense>
  );
}
