/**
 * Trims the transparent margin off the brand PNGs so they can be sized
 * predictably in the UI — otherwise a 32px logo renders as ~18px of artwork
 * floating inside empty space.
 *
 *   node scripts/crop-brand.mjs
 *
 * Pure Node (zlib only), so it needs no image dependency. Handles the 8-bit
 * RGBA non-interlaced PNGs the brand files use.
 */

import fs from "node:fs";
import zlib from "node:zlib";
import path from "node:path";

const SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

/* ── CRC32 ─────────────────────────────────────────────────── */

const CRC_TABLE = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();

function crc32(buf) {
  let c = -1;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}

/* ── Decode ────────────────────────────────────────────────── */

function decode(file) {
  const buf = fs.readFileSync(file);
  if (!buf.subarray(0, 8).equals(SIG)) throw new Error(`${file} is not a PNG`);

  let pos = 8;
  let ihdr = null;
  const idat = [];

  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos);
    const type = buf.toString("ascii", pos + 4, pos + 8);
    const data = buf.subarray(pos + 8, pos + 8 + len);
    if (type === "IHDR") {
      ihdr = {
        width: data.readUInt32BE(0),
        height: data.readUInt32BE(4),
        depth: data[8],
        colorType: data[9],
        interlace: data[12],
      };
    } else if (type === "IDAT") {
      idat.push(data);
    } else if (type === "IEND") break;
    pos += 12 + len;
  }

  if (!ihdr) throw new Error("no IHDR");
  if (ihdr.depth !== 8 || ihdr.colorType !== 6 || ihdr.interlace !== 0) {
    throw new Error(
      `${path.basename(file)}: expected 8-bit RGBA, non-interlaced (got depth ${ihdr.depth}, colour ${ihdr.colorType}, interlace ${ihdr.interlace})`,
    );
  }

  const raw = zlib.inflateSync(Buffer.concat(idat));
  const { width, height } = ihdr;
  const bpp = 4;
  const stride = width * bpp;
  const out = Buffer.alloc(height * stride);

  let src = 0;
  for (let y = 0; y < height; y++) {
    const filter = raw[src++];
    const line = raw.subarray(src, src + stride);
    src += stride;
    const cur = out.subarray(y * stride, (y + 1) * stride);
    const prev = y > 0 ? out.subarray((y - 1) * stride, y * stride) : null;

    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? cur[x - bpp] : 0;
      const b = prev ? prev[x] : 0;
      const c = prev && x >= bpp ? prev[x - bpp] : 0;
      let v = line[x];
      switch (filter) {
        case 0: break;
        case 1: v += a; break;
        case 2: v += b; break;
        case 3: v += (a + b) >> 1; break;
        case 4: {
          const p = a + b - c;
          const pa = Math.abs(p - a);
          const pb = Math.abs(p - b);
          const pc = Math.abs(p - c);
          v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
          break;
        }
        default: throw new Error(`unknown filter ${filter}`);
      }
      cur[x] = v & 0xff;
    }
  }

  return { width, height, pixels: out };
}

/* ── Encode ────────────────────────────────────────────────── */

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function encode({ width, height, pixels }) {
  const stride = width * 4;
  const raw = Buffer.alloc(height * (stride + 1));
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0; // filter: none
    pixels.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;

  return Buffer.concat([
    SIG,
    chunk("IHDR", ihdr),
    chunk("IDAT", zlib.deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

/* ── Crop ──────────────────────────────────────────────────── */

/** @param pad extra transparent margin to keep, as a fraction of the longest side */
function crop(img, { alphaThreshold = 8, pad = 0.02 } = {}) {
  const { width, height, pixels } = img;
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (pixels[(y * width + x) * 4 + 3] > alphaThreshold) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < 0) throw new Error("image is fully transparent");

  const margin = Math.round(Math.max(maxX - minX, maxY - minY) * pad);
  minX = Math.max(0, minX - margin);
  minY = Math.max(0, minY - margin);
  maxX = Math.min(width - 1, maxX + margin);
  maxY = Math.min(height - 1, maxY + margin);

  const w = maxX - minX + 1;
  const h = maxY - minY + 1;
  const out = Buffer.alloc(w * h * 4);

  for (let y = 0; y < h; y++) {
    pixels.copy(
      out,
      y * w * 4,
      ((y + minY) * width + minX) * 4,
      ((y + minY) * width + maxX + 1) * 4,
    );
  }

  return { width: w, height: h, pixels: out };
}

/* ── Run ───────────────────────────────────────────────────── */

const files = [
  { in: "public/brand/activex-mark.png", out: "public/brand/activex-mark.png" },
  { in: "public/brand/activex-stamp.png", out: "public/brand/activex-stamp.png" },
];

for (const f of files) {
  const before = decode(f.in);
  const after = crop(before);
  fs.writeFileSync(f.out, encode(after));
  console.log(
    `  ${path.basename(f.out)}: ${before.width}x${before.height} → ${after.width}x${after.height}`,
  );
}

/* ── App icons ─────────────────────────────────────────────── */

/** Centres `img` on a solid square canvas, scaled to `fill` of the side. */
function tile(img, { side, bg, fill = 0.66, radius = 0 }) {
  const out = Buffer.alloc(side * side * 4);
  const [br, bgc, bb] = bg;

  for (let y = 0; y < side; y++) {
    for (let x = 0; x < side; x++) {
      const i = (y * side + x) * 4;
      let a = 255;
      if (radius > 0) {
        // Round the corners so the icon doesn't look boxy when a platform
        // declines to mask it.
        const dx = Math.min(x, side - 1 - x);
        const dy = Math.min(y, side - 1 - y);
        if (dx < radius && dy < radius) {
          const d = Math.hypot(radius - dx, radius - dy);
          a = d <= radius ? 255 : d <= radius + 1 ? Math.round(255 * (radius + 1 - d)) : 0;
        }
      }
      out[i] = br;
      out[i + 1] = bgc;
      out[i + 2] = bb;
      out[i + 3] = a;
    }
  }

  const scale = Math.min((side * fill) / img.width, (side * fill) / img.height);
  const w = Math.round(img.width * scale);
  const h = Math.round(img.height * scale);
  const ox = Math.round((side - w) / 2);
  const oy = Math.round((side - h) / 2);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const sx = Math.min(img.width - 1, Math.floor(x / scale));
      const sy = Math.min(img.height - 1, Math.floor(y / scale));
      const s = (sy * img.width + sx) * 4;
      const alpha = img.pixels[s + 3] / 255;
      if (alpha === 0) continue;
      const d = ((y + oy) * side + (x + ox)) * 4;
      for (let c = 0; c < 3; c++) {
        out[d + c] = Math.round(img.pixels[s + c] * alpha + out[d + c] * (1 - alpha));
      }
      out[d + 3] = Math.max(out[d + 3], Math.round(alpha * 255));
    }
  }

  return { width: side, height: side, pixels: out };
}

const AX_INK = [11, 16, 51];
const mark = decode("public/brand/activex-mark.png");

for (const [side, name, radius, fill] of [
  [512, "icon-512.png", 96, 0.64],
  [192, "icon-192.png", 36, 0.64],
  [180, "apple-icon.png", 0, 0.62],
  [32, "favicon-32.png", 6, 0.78],
]) {
  fs.writeFileSync(
    `public/${name}`,
    encode(tile(mark, { side, bg: AX_INK, radius, fill })),
  );
  console.log(`  ${name}: ${side}x${side}`);
}
