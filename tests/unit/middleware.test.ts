import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { middleware } from "@/middleware";
import { SESSION_COOKIE, signSession } from "@/lib/jwt";
import type { Role } from "@/lib/constants";
import { session } from "../fixtures";

async function request(path: string, opts: { role?: Role; status?: string } | null = null) {
  const req = new NextRequest(new URL(path, "http://localhost:3000"));
  if (opts) {
    const token = await signSession(
      session({ role: opts.role ?? "member", status: opts.status ?? "active" }),
    );
    req.cookies.set(SESSION_COOKIE, token);
  }
  return middleware(req);
}

function location(res: Response) {
  const loc = res.headers.get("location");
  return loc ? new URL(loc) : null;
}

describe("middleware", () => {
  it("lets public pages through", async () => {
    const res = await request("/events");
    expect(location(res)).toBeNull();
  });

  it("sends signed-out visitors to /login, remembering where they were going", async () => {
    const loc = location(await request("/dashboard/progress"));
    expect(loc?.pathname).toBe("/login");
    expect(loc?.searchParams.get("next")).toBe("/dashboard/progress");
  });

  it("protects trivia too", async () => {
    expect(location(await request("/trivia/some-quiz"))?.pathname).toBe("/login");
  });

  it("does not treat a lookalike prefix as protected", async () => {
    expect(location(await request("/dashboards"))).toBeNull();
  });

  it("treats an invalid cookie as signed out", async () => {
    const req = new NextRequest(new URL("/dashboard", "http://localhost:3000"));
    req.cookies.set(SESSION_COOKIE, "garbage");
    expect(location(await middleware(req))?.pathname).toBe("/login");
  });

  it("treats a suspended account as signed out", async () => {
    const loc = location(await request("/dashboard", { status: "suspended" }));
    expect(loc?.pathname).toBe("/login");
  });

  it("lets an active member into the dashboard", async () => {
    expect(location(await request("/dashboard", { role: "member" }))).toBeNull();
  });

  it("keeps members out of /admin", async () => {
    const loc = location(await request("/admin/members", { role: "member" }));
    expect(loc?.pathname).toBe("/dashboard");
    expect(loc?.searchParams.get("error")).toBe("forbidden");
  });

  it.each(["co_head", "head", "vice_president", "president", "dev"] as Role[])(
    "lets %s into /admin",
    async (role) => {
      expect(location(await request("/admin", { role }))).toBeNull();
    },
  );

  it("bounces signed-in members away from /login and /join", async () => {
    for (const path of ["/login", "/join"]) {
      const loc = location(await request(`${path}?x=1`, { role: "member" }));
      expect(loc?.pathname).toBe("/dashboard");
      expect(loc?.search).toBe("");
    }
  });

  it("shows /login to a suspended account rather than looping", async () => {
    expect(location(await request("/login", { status: "suspended" }))).toBeNull();
  });
});
