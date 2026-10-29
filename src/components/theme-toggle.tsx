"use client";

import * as React from "react";
import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";

export function ThemeToggle({ className }: { className?: string }) {
  const [theme, setTheme] = React.useState<"light" | "dark">("light");
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
    const stored = (() => {
      try {
        return localStorage.getItem("ax-theme");
      } catch {
        return null;
      }
    })();
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const next = stored === "dark" || stored === "light" ? stored : prefersDark ? "dark" : "light";
    setTheme(next as "light" | "dark");
    document.documentElement.setAttribute("data-theme", next);
  }, []);

  const toggle = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.setAttribute("data-theme", next);
    try {
      localStorage.setItem("ax-theme", next);
    } catch {
      /* private mode */
    }
  };

  return (
    <button
      onClick={toggle}
      aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
      className={cn(
        "inline-flex size-9 items-center justify-center rounded-xl border border-[var(--border)]",
        "text-[var(--text-muted)] transition-all hover:bg-[var(--bg-subtle)] hover:text-[var(--text)]",
        className,
      )}
    >
      {mounted && theme === "dark" ? <Moon className="size-4" /> : <Sun className="size-4" />}
    </button>
  );
}

/** Inline script that applies the stored theme before paint, avoiding a flash. */
export const themeScript = `
(function(){try{
  var s = localStorage.getItem('ax-theme');
  var d = window.matchMedia('(prefers-color-scheme: dark)').matches;
  document.documentElement.setAttribute('data-theme', s === 'dark' || s === 'light' ? s : (d ? 'dark' : 'light'));
}catch(e){}})();
`;
