import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * The root layout's inline scripts must come from server-side modules.
 *
 * A server component that imports a value from a "use client" file gets a
 * client reference, not the value. Inside `<head>` that made hydration wait
 * on a JS chunk, and when the chunk was late React resumed in the wrong place
 * and threw the whole server render away (error #418). The bug only showed up
 * now and then, in production builds, so the only cheap guard is this one.
 */
const root = resolve(__dirname, "../..");
const layout = readFileSync(resolve(root, "src/app/layout.tsx"), "utf8");

function sourceOf(binding: string) {
  const match = layout.match(
    new RegExp(`import\\s*{[^}]*\\b${binding}\\b[^}]*}\\s*from\\s*["']@/([^"']+)["']`),
  );
  if (!match) throw new Error(`${binding} is not imported from an @/ module`);
  const base = resolve(root, "src", match[1]);
  const file = [".ts", ".tsx", "/index.ts"].map((ext) => base + ext).find(existsSync);
  if (!file) throw new Error(`cannot find the module for ${binding}`);
  return readFileSync(file, "utf8");
}

describe("root layout <head>", () => {
  const scripts = [...layout.matchAll(/dangerouslySetInnerHTML=\{\{\s*__html:\s*(\w+)\s*\}\}/g)].map(
    (m) => m[1],
  );

  it("has inline scripts to check", () => {
    expect(scripts.length).toBeGreaterThan(0);
  });

  it.each(scripts)("imports %s from a module that is not a client module", (binding) => {
    expect(sourceOf(binding)).not.toMatch(/^\s*["']use client["']/);
  });
});
