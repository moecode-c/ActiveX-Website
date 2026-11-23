"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { spreadsFor, type IssueVM, type MagazinePage } from "@/lib/magazine";
import { PageView, type IssueContext } from "@/components/magazine/page-view";

/* ──────────────────────────────────────────────────────────────
   Reading an issue like a real magazine: grab a page and turn it.

   On a wide screen it's an open magazine: the cover sits closed on
   the right, you drag it over to open it, and from then on pages
   turn around the spine two at a time. On a phone it's one page that
   you peel away with your thumb. Arrow keys, the side buttons and a
   tap on either side do the same turn for you.

   The turn is one CSS 3D transform, no library. Only the pages on
   screen (plus the ones under a page mid-turn) are in the DOM, so only
   their photos download; the next spread's photos are warmed quietly
   once the current ones are in.
   ────────────────────────────────────────────────────────────── */

type Slot = number | null;
/** What's on the left and right of an open spread. A phone has only `right`. */
type Spread = { left: Slot; right: Slot };

function useWide() {
  const [wide, setWide] = React.useState(false);
  React.useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const update = () => setWide(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return wide;
}

function toSpreads(count: number, wide: boolean): Spread[] {
  return spreadsFor(count, wide).map((s) => {
    if (!wide) return { left: null, right: s[0] };
    if (s.length === 2) return { left: s[0], right: s[1] };
    // The cover sits on the right like a closed magazine; a lone last page on the left.
    return s[0] === 0 ? { left: null, right: 0 } : { left: s[0], right: null };
  });
}

function imagesOf(page: MagazinePage | undefined): string[] {
  if (!page) return [];
  const urls = page.bgImage ? [page.bgImage] : [];
  for (const b of page.blocks) {
    if (b.type === "image" && b.src) urls.push(b.src);
    if (b.type === "gallery") urls.push(...b.images.filter(Boolean));
  }
  return urls;
}

const easeOut = (t: number) => 1 - (1 - t) ** 3;

export function MagazineReader({ issue }: { issue: IssueVM }) {
  const wide = useWide();
  const spreads = React.useMemo(() => toSpreads(issue.pages.length, wide), [issue.pages.length, wide]);

  /* Remember the page, not the spread, so rotating a tablet keeps your place. */
  const [page, setPage] = React.useState(0);
  const index = Math.max(
    0,
    spreads.findIndex((s) => s.left === page || s.right === page),
  );
  const current = spreads[index];

  /* A turn in progress: which way, and how far (0 → 1). */
  const [flip, setFlip] = React.useState<{ dir: 1 | -1; p: number } | null>(null);
  const flipRef = React.useRef(flip);
  flipRef.current = flip;
  const animating = React.useRef(false);
  /** A turn asked for mid-animation (a quick double tap of →) runs right after. */
  const queued = React.useRef<1 | -1 | null>(null);
  const goRef = React.useRef<(dir: 1 | -1) => void>(() => {});

  const firstOf = (s: Spread) => (s.left ?? s.right ?? 0);

  const commit = React.useCallback(
    (to: number) => {
      const s = spreads[to];
      if (!s) return;
      setPage(firstOf(s));
      history.replaceState(null, "", `#p${firstOf(s) + 1}`);
    },
    [spreads],
  );

  /** Ease the turn from wherever it is to fully turned (1) or back flat (0). */
  const settle = React.useCallback(
    (target: 0 | 1, dir: 1 | -1, from: number) => {
      animating.current = true;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const duration = reduce ? 1 : 120 + 480 * Math.abs(target - from);
      const t0 = performance.now();
      const step = (now: number) => {
        const t = Math.min(1, (now - t0) / duration);
        const p = from + (target - from) * easeOut(t);
        setFlip({ dir, p });
        if (t < 1) return requestAnimationFrame(step);
        if (target === 1) commit(index + dir);
        setFlip(null);
        animating.current = false;
        const next = queued.current;
        queued.current = null;
        // After React has applied the new page, so the turn starts from it.
        if (next) requestAnimationFrame(() => goRef.current(next));
      };
      requestAnimationFrame(step);
    },
    [commit, index],
  );

  const go = React.useCallback(
    (dir: 1 | -1) => {
      if (animating.current || flipRef.current) {
        queued.current = dir;
        return;
      }
      if (!spreads[index + dir]) return;
      settle(1, dir, 0);
    },
    [index, spreads, settle],
  );
  goRef.current = go;

  /* #p5 opens on page 5, so a page can be shared. */
  React.useEffect(() => {
    const m = /^#p(\d+)$/.exec(window.location.hash);
    if (m) setPage(Math.min(issue.pages.length - 1, Math.max(0, Number(m[1]) - 1)));
  }, [issue.pages.length]);

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === "ArrowRight" || e.key === "PageDown") go(1);
      if (e.key === "ArrowLeft" || e.key === "PageUp") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go]);

  /* Warm the next spread's photos once this one has had a moment to load. */
  React.useEffect(() => {
    const next = spreads[index + 1];
    if (!next) return;
    const t = window.setTimeout(() => {
      for (const i of [next.left, next.right]) {
        if (i != null) for (const src of imagesOf(issue.pages[i])) new Image().src = src;
      }
    }, 1200);
    return () => window.clearTimeout(t);
  }, [spreads, index, issue.pages]);

  /* ── Grabbing a page ──────────────────────────────────────── */

  const book = React.useRef<HTMLDivElement>(null);
  const grab = React.useRef<{ x: number; t: number; dir: 1 | -1 | 0; moved: boolean } | null>(null);

  function onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (animating.current || e.button !== 0) return;
    grab.current = { x: e.clientX, t: performance.now(), dir: 0, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const g = grab.current;
    if (!g || !book.current) return;
    const dx = e.clientX - g.x;
    if (!g.moved && Math.abs(dx) < 6) return;
    g.moved = true;
    if (!g.dir) {
      const dir = dx < 0 ? 1 : -1;
      if (!spreads[index + dir]) return; // Nothing to turn to that way.
      g.dir = dir;
    }
    // Drag across a page and a half to turn it all the way.
    const span = (book.current.offsetWidth / (wide ? 2 : 1)) * 1.5;
    const p = Math.min(1, Math.max(0, (-dx * g.dir) / span));
    setFlip({ dir: g.dir, p });
  }

  /** The browser took the touch over, usually to scroll: put the page back. */
  function onPointerCancel() {
    const g = grab.current;
    grab.current = null;
    const f = flipRef.current;
    if (g?.dir && f) settle(0, g.dir, f.p);
  }

  function onPointerUp(e: React.PointerEvent<HTMLDivElement>) {
    const g = grab.current;
    grab.current = null;
    if (!g) return;

    // A tap turns towards the side you tapped.
    if (!g.moved) {
      const box = e.currentTarget.getBoundingClientRect();
      const x = (e.clientX - box.left) / box.width;
      if (x > (wide ? 0.5 : 0.66)) go(1);
      else if (x < (wide ? 0.5 : 0.34)) go(-1);
      return;
    }

    const f = flipRef.current;
    if (!f || !g.dir) return;
    const speed = Math.abs(e.clientX - g.x) / Math.max(1, performance.now() - g.t);
    // Past a third of the way, or flicked, it turns; otherwise it falls back.
    settle(f.p > 0.33 || (speed > 0.6 && f.p > 0.05) ? 1 : 0, g.dir, f.p);
  }

  /* ── Drawing ──────────────────────────────────────────────── */

  const context: IssueContext = {
    masthead: issue.masthead,
    issueNumber: issue.issueNumber,
    accent: issue.accent,
    date: issue.publishedAt,
  };

  if (!issue.pages.length || !current) {
    return <p className="py-20 text-center text-[var(--text-muted)]">This issue has no pages yet.</p>;
  }

  const target = flip ? spreads[index + flip.dir] : null;
  const draw = (i: Slot) =>
    i == null ? null : <PageView key={issue.pages[i].id} page={issue.pages[i]} issue={context} pageNumber={i + 1} />;

  /* What lies flat underneath, and what's on each side of the sheet being turned. */
  let under: Spread = current;
  let sheet: { side: "left" | "right"; front: Slot; back: Slot; angle: number } | null = null;
  if (flip && target) {
    const p = flip.p;
    if (wide) {
      if (flip.dir === 1) {
        under = { left: current.left, right: target.right };
        sheet = { side: "right", front: current.right, back: target.left, angle: -180 * p };
      } else {
        under = { left: target.left, right: current.right };
        sheet = { side: "left", front: current.left, back: target.right, angle: 180 * p };
      }
    } else if (flip.dir === 1) {
      under = { left: null, right: target.right };
      sheet = { side: "right", front: current.right, back: null, angle: -180 * p };
    } else {
      under = { left: null, right: current.right };
      sheet = { side: "right", front: target.right, back: null, angle: -180 * (1 - p) };
    }
  }

  const shade = flip ? Math.sin(Math.PI * flip.p) : 0;
  const atStart = index === 0;
  const atEnd = index === spreads.length - 1;
  const showing = [current.left, current.right].filter((i): i is number => i != null);

  return (
    <div>
      <div className="mb-4 flex items-center justify-between gap-4">
        <Link
          href="/magazine"
          className="ax-label inline-flex items-center gap-1.5 text-[11px] text-[var(--text-muted)] hover:text-[var(--text)]"
        >
          <ArrowLeft className="size-3.5" /> All issues
        </Link>
        <span className="ax-label text-[11px] tabular-nums text-[var(--text-muted)]">
          {showing.length > 1 ? `Pages ${showing[0] + 1}–${showing[1] + 1}` : `Page ${showing[0] + 1}`} of{" "}
          {issue.pages.length}
        </span>
      </div>

      <div className="relative">
        <div
          ref={book}
          role="region"
          aria-label="Magazine pages. Drag a page sideways, or use the arrow keys, to turn it."
          className={cn(
            "relative mx-auto grid cursor-grab touch-pan-y touch-pinch-zoom select-none [perspective:2400px] active:cursor-grabbing",
            wide ? "grid-cols-2" : "grid-cols-1",
          )}
          style={{
            // As big as fits: never taller than the screen, never wider than the column.
            width: wide
              ? "min(1120px, calc((100svh - 190px) / 1.35 * 2), 100%)"
              : "min(560px, calc((100svh - 170px) / 1.35), 100%)",
          }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerCancel}
          onDragStart={(e) => e.preventDefault()}
        >
          {/* The pages lying flat. */}
          {wide && <div className={cn(under.left != null && "shadow-[-6px_8px_0_0_var(--edge)]")}>{draw(under.left)}</div>}
          <div className={cn(under.right != null && "shadow-[8px_8px_0_0_var(--edge)]")}>{draw(under.right)}</div>

          {/* A shadow in the spine, so two pages read as one open magazine. */}
          {wide && under.left != null && under.right != null && (
            <div
              aria-hidden
              className="pointer-events-none absolute inset-y-0 left-1/2 z-10 w-16 -translate-x-1/2 bg-[linear-gradient(90deg,transparent,rgba(0,0,0,.22)_50%,transparent)]"
            />
          )}

          {/* The page being turned. */}
          {sheet && (
            <div
              className={cn(
                "absolute inset-y-0 z-20 [transform-style:preserve-3d]",
                wide ? "w-1/2" : "w-full",
                sheet.side === "right" ? "right-0 origin-left" : "left-0 origin-right",
              )}
              style={{ transform: `rotateY(${sheet.angle}deg)` }}
            >
              <div className="absolute inset-0 [backface-visibility:hidden]">
                {draw(sheet.front)}
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background: `linear-gradient(${sheet.side === "right" ? 90 : 270}deg, rgba(0,0,0,${0.35 * shade}), transparent 60%)`,
                  }}
                />
              </div>
              <div className="absolute inset-0 [backface-visibility:hidden] [transform:rotateY(180deg)]">
                {sheet.back != null ? draw(sheet.back) : <div className="size-full bg-[#F7F5EF]" />}
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background: `linear-gradient(${sheet.side === "right" ? 270 : 90}deg, rgba(0,0,0,${0.3 * shade}), transparent 60%)`,
                  }}
                />
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => go(-1)}
          disabled={atStart}
          aria-label="Previous page"
          className="absolute left-0 top-1/2 z-30 hidden -translate-y-1/2 border-2 border-[var(--border)] bg-[var(--bg-elevated)] p-2.5 transition-opacity hover:bg-ax-yellow hover:text-ax-ink disabled:opacity-0 sm:block"
        >
          <ChevronLeft className="size-5" />
        </button>
        <button
          type="button"
          onClick={() => go(1)}
          disabled={atEnd}
          aria-label="Next page"
          className="absolute right-0 top-1/2 z-30 hidden -translate-y-1/2 border-2 border-[var(--border)] bg-[var(--bg-elevated)] p-2.5 transition-opacity hover:bg-ax-yellow hover:text-ax-ink disabled:opacity-0 sm:block"
        >
          <ChevronRight className="size-5" />
        </button>
      </div>

      <p className="mt-4 text-center text-xs text-[var(--text-muted)]">
        {atStart ? "Grab the cover and drag it left to open." : "Drag a page to turn it, or tap either side."}
      </p>

      {/* Jump to any page. Numbers only, no thumbnails, so no extra downloads. */}
      <nav aria-label="Pages" className="mt-4 flex flex-wrap justify-center gap-1.5">
        {spreads.map((s, i) => {
          const nums = [s.left, s.right].filter((n): n is number => n != null);
          return (
            <button
              key={nums.join("-")}
              type="button"
              onClick={() => !flip && commit(i)}
              aria-current={i === index ? "page" : undefined}
              className={cn(
                "ax-label min-w-9 border-2 px-2 py-1.5 text-[11px] tabular-nums transition-colors",
                i === index
                  ? "border-ax-ink bg-ax-yellow text-ax-ink"
                  : "border-[var(--border-soft)] text-[var(--text-muted)] hover:border-[var(--border)]",
              )}
            >
              {nums.map((n) => n + 1).join("–")}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
