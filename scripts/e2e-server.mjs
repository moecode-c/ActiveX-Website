#!/usr/bin/env node
/**
 * The server Playwright tests run against.
 *
 *   node scripts/e2e-server.mjs            # after `next build`
 *
 * Starts a throwaway MongoDB (unless E2E_MONGODB_URI points at one), seeds it
 * with the demo club and a known Admin Dev login, then runs `next start` with
 * that database. Nothing here can reach the real Atlas cluster in .env.local:
 * variables set on the process win over .env files.
 */
import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { MongoMemoryServer } from "mongodb-memory-server";

const root = fileURLToPath(new URL("..", import.meta.url));
const port = process.env.E2E_PORT ?? "3100";

let mongo = null;
let uri = process.env.E2E_MONGODB_URI;
if (!uri) {
  mongo = await MongoMemoryServer.create();
  uri = `${mongo.getUri().replace(/\/$/, "")}/activex_e2e`;
}

const env = {
  ...process.env,
  MONGODB_URI: uri,
  AUTH_SECRET: process.env.AUTH_SECRET ?? "e2e-secret-that-is-long-enough-0123456789",
  NEXT_PUBLIC_SITE_URL: `http://localhost:${port}`,
  // Test-only credentials for a database that is thrown away after the run.
  DEV_EMAIL: process.env.E2E_DEV_EMAIL ?? "e2e.dev@miuegypt.edu.eg",
  DEV_PASSWORD: process.env.E2E_DEV_PASSWORD ?? "e2e-dev-password",
};

console.log("[e2e] seeding demo data…");
const seed = spawnSync(process.execPath, ["scripts/seed.mjs", "--demo"], {
  cwd: root,
  env,
  stdio: ["ignore", "ignore", "inherit"],
});
if (seed.status !== 0) {
  console.error("[e2e] seed failed");
  await mongo?.stop();
  process.exit(1);
}

console.log(`[e2e] starting next on :${port}`);
const nextBin = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));
const next = spawn(process.execPath, [nextBin, "start", "-p", port], {
  cwd: root,
  env,
  stdio: "inherit",
});

async function shutdown(code = 0) {
  next.kill();
  await mongo?.stop();
  process.exit(code);
}

for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => shutdown(0));
next.on("exit", (code) => shutdown(code ?? 0));
