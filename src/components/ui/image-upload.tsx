"use client";

import * as React from "react";
import { ImagePlus, Link2, Loader2, Trash2, Upload, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button, Input } from "@/components/ui";
import { compressImage } from "@/lib/compress-image";

/* ──────────────────────────────────────────────────────────────
   Pick a file the way every other site does: click the box, or
   drag one onto it. Pasting a URL is still there for an image that
   already lives somewhere else, but it is no longer the only way in.
   ────────────────────────────────────────────────────────────── */

const ACCEPT = "image/png,image/jpeg,image/webp,image/gif,image/avif,image/svg+xml";

async function upload(original: File): Promise<string> {
  /* Shrink it here first: the server, the database and every visitor's
     data plan only ever see the compressed copy. */
  const file = await compressImage(original);
  const body = new FormData();
  body.append("file", file);

  const res = await fetch("/api/uploads", { method: "POST", body });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error ?? "The upload failed. Try again.");
  return data.url as string;
}

/** Shared drop-target behaviour: the only fiddly part is the counter. */
function useDropTarget(onFiles: (files: File[]) => void, disabled = false) {
  const [over, setOver] = React.useState(false);
  /* dragenter/dragleave fire for every child element, so count depth. */
  const depth = React.useRef(0);

  const reset = () => {
    depth.current = 0;
    setOver(false);
  };

  return {
    over,
    handlers: {
      onDragEnter: (e: React.DragEvent) => {
        if (disabled) return;
        e.preventDefault();
        depth.current += 1;
        setOver(true);
      },
      onDragOver: (e: React.DragEvent) => {
        if (disabled) return;
        e.preventDefault();
      },
      onDragLeave: (e: React.DragEvent) => {
        if (disabled) return;
        e.preventDefault();
        depth.current -= 1;
        if (depth.current <= 0) reset();
      },
      onDrop: (e: React.DragEvent) => {
        if (disabled) return;
        e.preventDefault();
        reset();
        const files = Array.from(e.dataTransfer.files).filter((f) => f.type.startsWith("image/"));
        if (files.length) onFiles(files);
      },
    },
  };
}

/* ── One image ─────────────────────────────────────────────── */

export function ImageUpload({
  value,
  onChange,
  label = "Upload an image",
  hint,
  className,
  previewClassName,
  disabled,
}: {
  value: string;
  onChange: (url: string) => void;
  label?: string;
  hint?: string;
  className?: string;
  previewClassName?: string;
  disabled?: boolean;
}) {
  const input = React.useRef<HTMLInputElement>(null);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");
  const [linking, setLinking] = React.useState(false);
  const [link, setLink] = React.useState("");

  const take = React.useCallback(
    async (files: File[]) => {
      const file = files[0];
      if (!file) return;
      setError("");
      setBusy(true);
      try {
        onChange(await upload(file));
      } catch (err) {
        setError(err instanceof Error ? err.message : "The upload failed.");
      } finally {
        setBusy(false);
      }
    },
    [onChange],
  );

  const { over, handlers } = useDropTarget(take, disabled || busy);

  if (value) {
    return (
      <div className={className}>
        <div className="group relative inline-block">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={value}
            alt=""
            className={cn(
              "max-h-44 w-auto max-w-full border-2 border-[var(--border)] object-cover",
              previewClassName,
            )}
          />
          <button
            type="button"
            onClick={() => onChange("")}
            disabled={disabled}
            aria-label="Remove image"
            className="absolute -right-2 -top-2 border-2 border-[var(--border)] bg-rose-600 p-1.5 text-white transition-transform hover:scale-110"
          >
            <Trash2 className="size-3.5" />
          </button>
        </div>

        <div className="mt-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            icon={<Upload className="size-3.5" />}
            onClick={() => input.current?.click()}
            disabled={disabled || busy}
            loading={busy}
          >
            Replace
          </Button>
        </div>

        <input
          ref={input}
          type="file"
          accept={ACCEPT}
          className="hidden"
          onChange={(e) => {
            take(Array.from(e.target.files ?? []));
            e.target.value = "";
          }}
        />
        {error && <p className="mt-1.5 text-xs font-semibold text-rose-600">{error}</p>}
      </div>
    );
  }

  return (
    <div className={className}>
      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-disabled={disabled}
        onClick={() => !disabled && !busy && input.current?.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            if (!disabled && !busy) input.current?.click();
          }
        }}
        {...handlers}
        className={cn(
          "flex flex-col items-center justify-center gap-2 border-2 border-dashed px-4 py-7 text-center transition-colors",
          "border-[var(--border-soft)] bg-[var(--bg-subtle)]",
          "hover:border-ax-blue hover:bg-[var(--bg-elevated)]",
          over && "border-ax-blue bg-[var(--bg-elevated)]",
          (disabled || busy) && "pointer-events-none opacity-60",
        )}
      >
        {busy ? (
          <Loader2 className="size-5 animate-spin text-ax-blue dark:text-ax-blue-300" />
        ) : (
          <ImagePlus className="size-5 text-[var(--text-muted)]" />
        )}
        <p className="font-condensed text-sm font-bold uppercase tracking-[0.08em]">
          {busy ? "Uploading…" : label}
        </p>
        <p className="text-xs text-[var(--text-muted)]">
          {hint ?? "Drag one in, or click to browse. PNG, JPG, WebP, GIF or SVG. Big photos are compressed automatically."}
        </p>
      </div>

      <input
        ref={input}
        type="file"
        accept={ACCEPT}
        className="hidden"
        onChange={(e) => {
          take(Array.from(e.target.files ?? []));
          e.target.value = "";
        }}
      />

      {error && <p className="mt-1.5 text-xs font-semibold text-rose-600">{error}</p>}

      {/* The escape hatch for an image that already lives on the web. */}
      {linking ? (
        <div className="mt-2 flex gap-2">
          <Input
            autoFocus
            value={link}
            onChange={(e) => setLink(e.target.value)}
            placeholder="https://…"
            onKeyDown={(e) => {
              if (e.key === "Enter" && link.trim()) {
                e.preventDefault();
                onChange(link.trim());
                setLink("");
                setLinking(false);
              }
            }}
          />
          <Button
            type="button"
            variant="outline"
            disabled={!link.trim()}
            onClick={() => {
              onChange(link.trim());
              setLink("");
              setLinking(false);
            }}
          >
            Use
          </Button>
          <Button type="button" variant="ghost" onClick={() => setLinking(false)}>
            Cancel
          </Button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setLinking(true)}
          disabled={disabled}
          className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-muted)] underline-offset-2 hover:text-ax-blue dark:hover:text-ax-blue-300 hover:underline"
        >
          <Link2 className="size-3" />
          Or paste a link
        </button>
      )}
    </div>
  );
}

/* ── Many images ───────────────────────────────────────────── */

export function ImageUploadList({
  value,
  onChange,
  label = "Add photos",
  hint,
  className,
  disabled,
}: {
  value: string[];
  onChange: (urls: string[]) => void;
  label?: string;
  hint?: string;
  className?: string;
  disabled?: boolean;
}) {
  const input = React.useRef<HTMLInputElement>(null);
  const [pending, setPending] = React.useState(0);
  const [error, setError] = React.useState("");

  /* Read the live list on every settle, so parallel uploads don't drop each
     other's results the way a stale closure over `value` would. */
  const latest = React.useRef(value);
  latest.current = value;

  const take = React.useCallback(
    async (files: File[]) => {
      if (!files.length) return;
      setError("");
      setPending((n) => n + files.length);

      await Promise.all(
        files.map(async (file) => {
          try {
            const url = await upload(file);
            onChange([...latest.current, url]);
            latest.current = [...latest.current, url];
          } catch (err) {
            setError(err instanceof Error ? err.message : "One image didn't upload.");
          } finally {
            setPending((n) => n - 1);
          }
        }),
      );
    },
    [onChange],
  );

  const { over, handlers } = useDropTarget(take, disabled);

  return (
    <div className={className}>
      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-disabled={disabled}
        onClick={() => !disabled && input.current?.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            if (!disabled) input.current?.click();
          }
        }}
        {...handlers}
        className={cn(
          "flex flex-col items-center justify-center gap-2 border-2 border-dashed px-4 py-6 text-center transition-colors",
          "border-[var(--border-soft)] bg-[var(--bg-subtle)]",
          "hover:border-ax-blue hover:bg-[var(--bg-elevated)]",
          over && "border-ax-blue bg-[var(--bg-elevated)]",
          disabled && "pointer-events-none opacity-60",
        )}
      >
        {pending > 0 ? (
          <Loader2 className="size-5 animate-spin text-ax-blue dark:text-ax-blue-300" />
        ) : (
          <ImagePlus className="size-5 text-[var(--text-muted)]" />
        )}
        <p className="font-condensed text-sm font-bold uppercase tracking-[0.08em]">
          {pending > 0 ? `Uploading ${pending}…` : label}
        </p>
        <p className="text-xs text-[var(--text-muted)]">
          {hint ?? "Drag them in, or click to browse. You can pick several at once."}
        </p>
      </div>

      <input
        ref={input}
        type="file"
        accept={ACCEPT}
        multiple
        className="hidden"
        onChange={(e) => {
          take(Array.from(e.target.files ?? []));
          e.target.value = "";
        }}
      />

      {error && <p className="mt-1.5 text-xs font-semibold text-rose-600">{error}</p>}

      {Boolean(value.length) && (
        <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5">
          {value.map((src, i) => (
            <div key={`${src}-${i}`} className="group relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={src}
                alt=""
                className="aspect-square w-full border-2 border-[var(--border)] object-cover"
              />
              <button
                type="button"
                onClick={() => onChange(value.filter((_, j) => j !== i))}
                aria-label="Remove image"
                className="absolute -right-1.5 -top-1.5 border-2 border-[var(--border)] bg-rose-600 p-1 text-white opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
              >
                <X className="size-3" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
