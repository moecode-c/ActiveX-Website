"use client";

import { useSyncExternalStore } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";

function subscribe(onChange: () => void) {
  const mq = window.matchMedia(QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

/**
 * Whether the visitor asked their system for less motion.
 *
 * framer-motion's own `useReducedMotion` reads the media query on the very
 * first client render, but the server can't know it and renders as if
 * motion were fine. For anyone with the setting on, every component that
 * branches on it rendered different HTML in the browser than the server sent,
 * React threw the page away and rebuilt it, and the streamed-in sections
 * after it crashed. This answers `false` while hydrating, exactly like the
 * server, then the real value straight after.
 */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false,
  );
}
