#!/usr/bin/env node
// Starts the Next dev server on PORT (default 3000), first clearing out
// whatever else is already listening there.
import { execFileSync, spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const port = process.env.PORT ?? "3000";

function listenersOnPort(port) {
  const pids = new Set();

  if (process.platform === "win32") {
    // netstat is the one lookup available on every Windows box, shell or not.
    const rows = run("netstat", ["-ano", "-p", "TCP"]).split(/\r?\n/);
    for (const row of rows) {
      const cols = row.trim().split(/\s+/);
      if (cols.length < 5 || cols[3] !== "LISTENING") continue;
      if (!cols[1].endsWith(`:${port}`)) continue;
      pids.add(cols[4]);
    }
  } else {
    const out = run("lsof", ["-nP", `-iTCP:${port}`, "-sTCP:LISTEN", "-t"]);
    for (const pid of out.split(/\s+/)) if (pid) pids.add(pid);
  }

  pids.delete(String(process.pid));
  return [...pids];
}

function run(cmd, args) {
  try {
    return execFileSync(cmd, args, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  } catch {
    return "";
  }
}

function freePort(port) {
  for (const pid of listenersOnPort(port)) {
    console.log(`[dev] port ${port} is taken by pid ${pid} — stopping it`);
    if (process.platform === "win32") run("taskkill", ["/PID", pid, "/T", "/F"]);
    else run("kill", ["-9", pid]);
  }
}

freePort(port);

// Run Next's CLI entry with this same node binary — no shell, so the port
// argument is never re-parsed by cmd.exe.
const nextBin = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));
const next = spawn(process.execPath, [nextBin, "dev", "-p", port], { stdio: "inherit" });

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => next.kill(signal));
}

next.on("exit", (code) => process.exit(code ?? 0));
