/* ──────────────────────────────────────────────────────────────
   Compress an image in the browser before it is uploaded.

   A phone photo is 3–8 MB and 4000px wide; nothing on the site shows
   one wider than ~1600px. Re-encoding it as WebP at that size makes it
   roughly 20–40× smaller with no visible difference, and doing it here
   costs the server nothing — it never receives the big file at all.

   Anything that can't be compressed safely goes up untouched:
   SVGs (already tiny, and vectors), GIFs (would lose their animation),
   and any browser that can't decode or encode the file.
   ────────────────────────────────────────────────────────────── */

export interface CompressOptions {
  /** Longest side, in pixels. */
  maxSize?: number;
  /** 0–1. WebP at 0.8 is indistinguishable from the original on screen. */
  quality?: number;
}

export const DEFAULT_MAX_SIZE = 1600;
export const DEFAULT_QUALITY = 0.8;

/** Below this, and already small enough in pixels, a file isn't worth touching. */
const ALREADY_SMALL_BYTES = 150 * 1024;

/** Types that must never be re-encoded. */
const PASS_THROUGH = new Set(["image/svg+xml", "image/gif"]);

/** Scale (w, h) down so the longest side is at most `max`. Never scales up. */
export function fitWithin(width: number, height: number, max: number) {
  const longest = Math.max(width, height);
  if (longest <= max) return { width, height };
  const scale = max / longest;
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

/** Whether a file is a candidate for compression at all. */
export function canCompress(type: string): boolean {
  return type.startsWith("image/") && !PASS_THROUGH.has(type);
}

/** Swap a file name's extension to match what it was re-encoded as. */
export function renameFor(name: string, type: string): string {
  const ext = type === "image/webp" ? "webp" : type === "image/jpeg" ? "jpg" : "png";
  const base = (name || "image").replace(/\.[^./\\]+$/, "");
  return `${base}.${ext}`;
}

function encode(canvas: HTMLCanvasElement, type: string, quality: number) {
  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
}

export async function compressImage(file: File, options: CompressOptions = {}): Promise<File> {
  const maxSize = options.maxSize ?? DEFAULT_MAX_SIZE;
  const quality = options.quality ?? DEFAULT_QUALITY;

  if (!canCompress(file.type)) return file;
  if (typeof document === "undefined" || typeof createImageBitmap !== "function") return file;

  let bitmap: ImageBitmap;
  try {
    // "from-image" applies the EXIF rotation, so portrait phone photos stay upright.
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    return file; // A format this browser can't decode (e.g. AVIF on an old Safari).
  }

  try {
    const target = fitWithin(bitmap.width, bitmap.height, maxSize);
    const resized = target.width !== bitmap.width;
    if (!resized && file.size <= ALREADY_SMALL_BYTES) return file;

    const canvas = document.createElement("canvas");
    canvas.width = target.width;
    canvas.height = target.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(bitmap, 0, 0, target.width, target.height);

    // WebP keeps transparency and compresses best. A browser that can't encode
    // it hands back a PNG instead, so check what actually came out.
    let blob = await encode(canvas, "image/webp", quality);
    if (!blob || blob.type !== "image/webp") {
      // JPEG would flatten a transparent PNG onto black, so only use it for JPEGs.
      blob = file.type === "image/jpeg" ? await encode(canvas, "image/jpeg", quality) : blob;
    }
    if (!blob) return file;

    // Re-encoding an already well-compressed file can make it bigger. Keep
    // whichever is smaller — unless the original was too large in pixels.
    if (blob.size >= file.size && !resized) return file;

    return new File([blob], renameFor(file.name, blob.type), {
      type: blob.type,
      lastModified: Date.now(),
    });
  } catch {
    return file;
  } finally {
    bitmap.close();
  }
}
