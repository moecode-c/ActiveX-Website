"use client";

import * as React from "react";
import { ImageIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { PAGE_HEIGHT, pageColors, readableInk, type Block, type MagazinePage } from "@/lib/magazine";

/* ──────────────────────────────────────────────────────────────
   One magazine page, drawn the same way in the editor, its page
   thumbnails and the public reader.

   Every size is in container units (cqw), so the page is a scaled
   drawing: the same page looks identical at 140px in the page list
   and at 600px in the reader, like a real printed page would. That
   is also what makes free placement safe — a block dragged to
   "40% across, 60% down" is in that spot on a phone and a monitor.

   Blocks either flow (stacked in the page's columns) or are placed
   (dragged anywhere, with a width and a tilt). In the editor any
   block can be dragged; the first drag lifts it out of the flow.

   No fonts are downloaded for it: "serif" is the reader's own system
   serif, and display/sans are the fonts the site already loads.
   ────────────────────────────────────────────────────────────── */

export interface IssueContext {
  masthead: string;
  issueNumber: number;
  accent: string;
  /** ISO date the masthead prints. */
  date?: string | null;
}

export type BlockPos = { x: number; y: number; w: number };

const FONT: Record<string, string> = {
  display: "font-display uppercase",
  serif: "[font-family:Georgia,'Times_New_Roman',serif]",
  sans: "font-sans",
};

const HEADING_SIZE: Record<string, string> = {
  sm: "text-[5cqw] leading-[1]",
  md: "text-[7cqw] leading-[0.95]",
  lg: "text-[9.5cqw] leading-[0.9]",
  xl: "text-[13cqw] leading-[0.86]",
};

const ALIGN: Record<string, string> = {
  left: "text-left",
  center: "text-center",
  right: "text-right",
};

const SHAPE: Record<string, string> = {
  wide: "aspect-[16/10]",
  square: "aspect-square",
  tall: "aspect-[3/4]",
  natural: "",
};

const SPACER: Record<string, string> = { sm: "h-[2cqw]", md: "h-[5cqw]", lg: "h-[10cqw]" };

/**
 * Body copy scales with the page like everything else, with no minimum: a
 * floor for phones made text there bigger than in the editor, so a page that
 * fit when it was made got its last lines cut off on a phone. Readers pinch
 * to zoom instead, as with any magazine on a screen.
 */
const BODY = "text-[min(2.55cqw,17px)] leading-[1.55]";

/* Where a dragged block's edges and centre snap to, in page-widths. */
const MARGIN = 6;
const SNAP_X = [MARGIN, 50, 100 - MARGIN];
const SNAP_Y = [MARGIN, PAGE_HEIGHT / 2, PAGE_HEIGHT - MARGIN];
const SNAP_RANGE = 1.4;

const round = (n: number) => Math.round(n * 10) / 10;

/** Pull a box's left edge, centre or right edge onto the nearest guide. */
function snapAxis(start: number, size: number, guides: number[]) {
  let best: { value: number; guide: number; dist: number } | null = null;
  for (const guide of guides) {
    for (const offset of [0, size / 2, size]) {
      const dist = Math.abs(start + offset - guide);
      if (dist <= SNAP_RANGE && (!best || dist < best.dist)) {
        best = { value: guide - offset, guide, dist };
      }
    }
  }
  return best ? { value: best.value, guide: best.guide } : { value: start, guide: null };
}

export function PageView({
  page,
  issue,
  pageNumber,
  mode = "read",
  selectedBlockId,
  onSelectBlock,
  onPlaceBlock,
  className,
}: {
  page: MagazinePage;
  issue: IssueContext;
  pageNumber?: number;
  /** "thumb" draws photos as flat boxes, so a page list costs no bandwidth. */
  mode?: "read" | "edit" | "thumb";
  selectedBlockId?: string | null;
  onSelectBlock?: (id: string | null) => void;
  /** Editor only: a block was dragged or resized to here. */
  onPlaceBlock?: (id: string, pos: BlockPos) => void;
  className?: string;
}) {
  const { bg, ink } = pageColors(page);
  const editing = mode === "edit";
  const root = React.useRef<HTMLElement>(null);
  const [guides, setGuides] = React.useState<{ x: number | null; y: number | null }>({ x: null, y: null });
  const [dragging, setDragging] = React.useState(false);
  const flowRef = React.useRef<HTMLDivElement>(null);
  const [overflows, setOverflows] = React.useState(false);

  /* The page is a fixed shape, so anything past its bottom edge is cut off for
     readers. Say so while editing rather than letting it vanish silently. */
  React.useLayoutEffect(() => {
    if (!editing || !root.current) return;
    const article = root.current;
    const check = () => {
      const limit = article.getBoundingClientRect().bottom + 1;
      const parts = [flowRef.current, ...article.querySelectorAll<HTMLElement>("[data-block]")];
      setOverflows(parts.some((el) => el && el.getBoundingClientRect().bottom > limit));
    };
    check();
    const ro = new ResizeObserver(check);
    ro.observe(article);
    if (flowRef.current) ro.observe(flowRef.current);
    return () => ro.disconnect();
  }, [editing, page]);

  const style = {
    "--mag-bg": bg,
    "--mag-ink": ink,
    "--mag-accent": issue.accent,
    "--mag-on-accent": readableInk(issue.accent),
    backgroundColor: bg,
    color: ink,
  } as React.CSSProperties;

  /* ── Dragging and resizing (editor only) ──────────────────── */

  const gesture = React.useRef<{
    id: string;
    kind: "move" | "resize";
    pointerX: number;
    pointerY: number;
    start: BlockPos;
    height: number;
    unit: number;
    moved: boolean;
  } | null>(null);

  function begin(e: React.PointerEvent<HTMLElement>, block: Block, kind: "move" | "resize") {
    if (!editing || e.button !== 0 || !root.current) return;
    e.stopPropagation();
    onSelectBlock?.(block.id);

    const page = root.current.getBoundingClientRect();
    const unit = page.width / 100;
    const box = (e.currentTarget.closest("[data-block]") as HTMLElement).getBoundingClientRect();
    const start = block.pos ?? {
      x: round((box.left - page.left) / unit),
      y: round((box.top - page.top) / unit),
      w: round(box.width / unit),
    };

    gesture.current = {
      id: block.id,
      kind,
      pointerX: e.clientX,
      pointerY: e.clientY,
      start,
      height: box.height / unit,
      unit,
      moved: false,
    };
    // Capture on the page, not the block: a block's first drag lifts it out of
    // the flow, which re-mounts it elsewhere and would drop a capture held there.
    root.current.setPointerCapture(e.pointerId);
  }

  function track(e: React.PointerEvent<HTMLElement>) {
    const g = gesture.current;
    if (!g) return;
    const dx = (e.clientX - g.pointerX) / g.unit;
    const dy = (e.clientY - g.pointerY) / g.unit;
    // A click shouldn't nudge anything: wait for a real drag.
    if (!g.moved && Math.hypot(dx, dy) * g.unit < 4) return;
    if (!g.moved) {
      g.moved = true;
      setDragging(true);
    }

    if (g.kind === "resize") {
      const w = Math.min(150, Math.max(8, g.start.w + dx));
      onPlaceBlock?.(g.id, { ...g.start, w: round(w) });
      return;
    }

    let x = g.start.x + dx;
    let y = g.start.y + dy;
    let gx: number | null = null;
    let gy: number | null = null;
    // Hold Alt to place freely without snapping.
    if (!e.altKey) {
      const sx = snapAxis(x, g.start.w, SNAP_X);
      const sy = snapAxis(y, g.height, SNAP_Y);
      x = sx.value;
      y = sy.value;
      gx = sx.guide;
      gy = sy.guide;
    }
    setGuides({ x: gx, y: gy });
    onPlaceBlock?.(g.id, { x: round(x), y: round(y), w: g.start.w });
  }

  /* With the pointer captured by the page, the click that ends any press on a
     block lands on the page itself; it must not deselect what was just picked. */
  const swallowClick = React.useRef(false);

  function end(e: React.PointerEvent<HTMLElement>) {
    if (!gesture.current) return;
    root.current?.releasePointerCapture?.(e.pointerId);
    swallowClick.current = true;
    gesture.current = null;
    setDragging(false);
    setGuides({ x: null, y: null });
  }

  /* ── Drawing ──────────────────────────────────────────────── */

  const flow = page.blocks.filter((b) => !b.pos);
  const placed = page.blocks.filter((b) => b.pos);

  function wrap(block: Block, layer: number) {
    const selected = editing && selectedBlockId === block.id;
    const free = Boolean(block.pos);
    return (
      <div
        key={block.id}
        data-block={block.id}
        className={cn(
          "min-w-0",
          !free && (block.span === "full" || page.columns === 1) && "col-span-full",
          free && "absolute",
          ALIGN[block.align],
          editing && "cursor-grab touch-none outline-offset-[0.6cqw] hover:outline-2 hover:outline-dashed hover:outline-current/40",
          editing && dragging && selected && "cursor-grabbing",
          selected && "outline-3 outline-solid! outline-[var(--mag-accent)]!",
        )}
        style={{
          ...(block.pos
            ? {
                left: `${block.pos.x}cqw`,
                top: `${block.pos.y}cqw`,
                width: `${block.pos.w}cqw`,
                zIndex: 10 + layer,
              }
            : null),
          ...(block.rotate ? { transform: `rotate(${block.rotate}deg)` } : null),
        }}
        onPointerDown={editing ? (e) => begin(e, block, "move") : undefined}
        onClick={editing ? (e) => e.stopPropagation() : undefined}
      >
        <BlockView block={block} issue={issue} mode={mode} />
        {selected && (
          <span
            role="presentation"
            title="Drag to resize"
            className="absolute -right-[1.6cqw] top-1/2 z-10 h-[5cqw] min-h-4 w-[2cqw] min-w-2.5 -translate-y-1/2 cursor-ew-resize touch-none border-2 border-white bg-[var(--mag-accent)]"
            onPointerDown={(e) => begin(e, block, "resize")}
          />
        )}
      </div>
    );
  }

  return (
    <article
      ref={root}
      data-mode={mode}
      style={style}
      className={cn(
        "@container relative flex aspect-[1/1.35] w-full flex-col overflow-hidden",
        editing && "select-none",
        className,
      )}
      onPointerDown={editing ? () => (swallowClick.current = false) : undefined}
      onPointerMove={editing ? track : undefined}
      onPointerUp={editing ? end : undefined}
      onPointerCancel={editing ? end : undefined}
      onClick={
        editing
          ? () => {
              if (swallowClick.current) {
                swallowClick.current = false;
                return;
              }
              onSelectBlock?.(null);
            }
          : undefined
      }
    >
      {page.bgImage && (
        <>
          {mode === "thumb" ? (
            <div className="absolute inset-0 bg-current opacity-20" />
          ) : (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={page.bgImage}
              alt=""
              loading="lazy"
              decoding="async"
              draggable={false}
              className="absolute inset-0 size-full object-cover"
            />
          )}
          <div aria-hidden className="absolute inset-0 bg-black" style={{ opacity: page.bgDim / 100 }} />
        </>
      )}

      <div
        ref={flowRef}
        className={cn(
          "relative grid gap-x-[4cqw] gap-y-[3cqw] p-[6cqw]",
          page.columns === 2 && "grid-cols-2",
          page.columns === 3 && "grid-cols-3",
          page.valign === "center" && "my-auto",
          page.valign === "bottom" && "mt-auto",
        )}
      >
        {flow.map((b) => wrap(b, 0))}
        {editing && !page.blocks.length && (
          <p className="col-span-full py-[20cqw] text-center text-[3cqw] opacity-50">
            Empty page. Add a block from the panel.
          </p>
        )}
      </div>

      {placed.map((b) => wrap(b, page.blocks.indexOf(b)))}

      {/* Snap guides while dragging. */}
      {guides.x != null && (
        <span aria-hidden className="pointer-events-none absolute inset-y-0 z-50 w-px bg-fuchsia-500" style={{ left: `${guides.x}cqw` }} />
      )}
      {guides.y != null && (
        <span aria-hidden className="pointer-events-none absolute inset-x-0 z-50 h-px bg-fuchsia-500" style={{ top: `${guides.y}cqw` }} />
      )}

      {editing && overflows && (
        <p
          role="status"
          className="absolute inset-x-0 bottom-0 z-50 bg-rose-600 px-3 py-1.5 text-center text-xs font-semibold text-white"
        >
          Too much on this page: the end is cut off. Shorten something, or move it to a new page.
        </p>
      )}

      {pageNumber != null && pageNumber > 1 && (
        <span className="absolute bottom-[2.5cqw] right-[4cqw] z-40 text-[2cqw] font-bold tabular-nums opacity-60">
          {pageNumber}
        </span>
      )}
    </article>
  );
}

function BlockView({
  block,
  issue,
  mode,
}: {
  block: Block;
  issue: IssueContext;
  mode: "read" | "edit" | "thumb";
}) {
  switch (block.type) {
    case "masthead": {
      const date = issue.date ? new Date(issue.date) : new Date();
      return (
        <header>
          <div className="font-display text-[14cqw] uppercase leading-[0.82] tracking-tight [overflow-wrap:anywhere]">
            {block.name || issue.masthead}
          </div>
          <div
            className={cn(
              "mt-[2cqw] flex flex-wrap items-center gap-x-[3cqw] gap-y-[1cqw] border-y-[0.4cqw] border-current py-[1.2cqw] font-condensed text-[2.4cqw] font-bold uppercase tracking-[0.12em]",
              block.align === "center" && "justify-center",
              block.align === "right" && "justify-end",
            )}
          >
            <span>Issue {issue.issueNumber}</span>
            <span>
              {date.toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "Africa/Cairo" })}
            </span>
            {block.tagline && <span>{block.tagline}</span>}
          </div>
        </header>
      );
    }

    case "kicker":
      return block.text ? (
        <span className="inline-block bg-[var(--mag-accent)] px-[1.5cqw] py-[0.6cqw] font-condensed text-[2.4cqw] font-bold uppercase tracking-[0.14em] text-[var(--mag-on-accent)]">
          {block.text}
        </span>
      ) : null;

    case "heading":
      return (
        <h2 className={cn(FONT[block.font], HEADING_SIZE[block.size], "[overflow-wrap:anywhere]")}>
          {block.text}
        </h2>
      );

    case "text": {
      const paragraphs = block.body.split(/\n\s*\n/).filter((p) => p.trim());
      return (
        <div
          className={cn(FONT[block.font], BODY, "space-y-[1.6cqw] [overflow-wrap:anywhere]")}
          style={block.columns > 1 ? { columnCount: block.columns, columnGap: "4cqw" } : undefined}
        >
          {paragraphs.map((p, i) => (
            <p
              key={i}
              className={cn(
                "whitespace-pre-line",
                i === 0 &&
                  block.dropCap &&
                  "first-letter:float-left first-letter:mr-[1.2cqw] first-letter:mt-[0.6cqw] first-letter:font-display first-letter:text-[9cqw] first-letter:leading-[0.8]",
              )}
            >
              {p}
            </p>
          ))}
        </div>
      );
    }

    case "image":
      return (
        <figure>
          <Photo src={block.src} alt={block.alt} shape={block.shape} mode={mode} />
          {block.caption && (
            <figcaption className="mt-[1.2cqw] text-[2.1cqw] leading-snug opacity-75">{block.caption}</figcaption>
          )}
        </figure>
      );

    case "gallery": {
      const images = block.images.length ? block.images : mode === "read" ? [] : ["", "", ""];
      if (!images.length) return null;
      return (
        <figure>
          <div
            className={cn(
              "grid gap-[1.5cqw]",
              images.length === 2 || images.length === 4 ? "grid-cols-2" : "grid-cols-3",
            )}
          >
            {images.map((src, i) => (
              <Photo key={i} src={src} alt="" shape="square" mode={mode} />
            ))}
          </div>
          {block.caption && (
            <figcaption className="mt-[1.2cqw] text-[2.1cqw] leading-snug opacity-75">{block.caption}</figcaption>
          )}
        </figure>
      );
    }

    case "quote":
      return (
        <blockquote className="border-l-[1cqw] border-[var(--mag-accent)] pl-[3cqw]">
          <p className="font-display text-[6.5cqw] uppercase leading-[0.95] [overflow-wrap:anywhere]">
            <span className="text-[var(--mag-accent)]">“</span>
            {block.text}
            <span className="text-[var(--mag-accent)]">”</span>
          </p>
          {block.by && (
            <footer className="mt-[1.5cqw] font-condensed text-[2.4cqw] font-bold uppercase tracking-[0.12em] opacity-80">
              — {block.by}
            </footer>
          )}
        </blockquote>
      );

    case "qa":
      return (
        <dl className={cn(BODY, "space-y-[2.2cqw]")}>
          {block.items.map((item, i) => (
            <div key={i}>
              <dt className="font-condensed text-[2.8cqw] font-bold uppercase tracking-[0.06em]">
                <span className="mr-[1cqw] bg-[var(--mag-accent)] px-[0.8cqw] text-[var(--mag-on-accent)]">Q</span>
                {item.q}
              </dt>
              {item.a && <dd className="mt-[0.8cqw] whitespace-pre-line">{item.a}</dd>}
            </div>
          ))}
        </dl>
      );

    case "stat":
      return (
        <div className="border-t-[0.8cqw] border-[var(--mag-accent)] pt-[1.5cqw]">
          <div className="font-display text-[16cqw] leading-[0.85] tabular-nums">{block.value}</div>
          <div className="mt-[1cqw] font-condensed text-[2.6cqw] font-bold uppercase tracking-[0.1em] opacity-80">
            {block.label}
          </div>
        </div>
      );

    case "divider":
      return <hr className="border-0 border-t-[0.5cqw] border-current opacity-80" />;

    case "spacer":
      return <div className={SPACER[block.size]} />;
  }
}

function Photo({
  src,
  alt,
  shape,
  mode,
}: {
  src: string;
  alt: string;
  shape: string;
  mode: "read" | "edit" | "thumb";
}) {
  const box = cn("w-full", SHAPE[shape] || "aspect-[16/10]");

  if (!src || mode === "thumb") {
    if (!src && mode === "read") return null;
    return (
      <div className={cn(box, "flex items-center justify-center bg-current/15")}>
        {mode === "edit" && (
          <span className="flex flex-col items-center gap-[1cqw] text-[2.4cqw] opacity-60">
            <ImageIcon className="size-[5cqw]" />
            Add a photo
          </span>
        )}
      </div>
    );
  }

  return (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      draggable={false}
      className={cn(shape === "natural" ? "h-auto w-full" : cn(box, "object-cover"))}
    />
  );
}
