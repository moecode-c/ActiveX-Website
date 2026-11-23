import { describe, expect, it } from "vitest";
import { canCompress, compressImage, fitWithin, renameFor } from "@/lib/compress-image";

describe("fitWithin", () => {
  it("scales a landscape photo so the long side hits the limit", () => {
    expect(fitWithin(4000, 3000, 1600)).toEqual({ width: 1600, height: 1200 });
  });

  it("scales a portrait photo by its height", () => {
    expect(fitWithin(3024, 4032, 1600)).toEqual({ width: 1200, height: 1600 });
  });

  it("never scales up", () => {
    expect(fitWithin(800, 600, 1600)).toEqual({ width: 800, height: 600 });
  });

  it("never rounds a side down to zero", () => {
    expect(fitWithin(10000, 1, 1600)).toEqual({ width: 1600, height: 1 });
  });
});

describe("canCompress", () => {
  it("compresses raster photos", () => {
    for (const t of ["image/jpeg", "image/png", "image/webp", "image/avif"]) {
      expect(canCompress(t)).toBe(true);
    }
  });

  it("leaves SVGs and GIFs alone", () => {
    expect(canCompress("image/svg+xml")).toBe(false);
    expect(canCompress("image/gif")).toBe(false);
  });

  it("ignores anything that isn't an image", () => {
    expect(canCompress("application/pdf")).toBe(false);
  });
});

describe("renameFor", () => {
  it("swaps the extension to match the new type", () => {
    expect(renameFor("IMG_2041.HEIC.jpeg", "image/webp")).toBe("IMG_2041.HEIC.webp");
    expect(renameFor("cover.png", "image/jpeg")).toBe("cover.jpg");
  });

  it("names a nameless file", () => {
    expect(renameFor("", "image/webp")).toBe("image.webp");
  });
});

describe("compressImage", () => {
  it("returns the file untouched outside a browser", async () => {
    const file = new File([new Uint8Array(10)], "a.jpg", { type: "image/jpeg" });
    expect(await compressImage(file)).toBe(file);
  });

  it("returns SVGs untouched", async () => {
    const file = new File(["<svg/>"], "a.svg", { type: "image/svg+xml" });
    expect(await compressImage(file)).toBe(file);
  });
});
