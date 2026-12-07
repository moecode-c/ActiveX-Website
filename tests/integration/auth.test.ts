import { describe, expect, it } from "vitest";
import { changePassword, login } from "@/app/actions/auth";
import { verifyPassword } from "@/lib/auth";
import { SESSION_COOKIE, verifySession } from "@/lib/jwt";
import { User } from "@/models";
import { cookieJar, makeUser, signInAs } from "./helpers";

function form(fields: Record<string, string>) {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.set(k, v);
  return f;
}

describe("login", () => {
  it("asks for both fields", async () => {
    expect(await login(form({ email: "", password: "" }))).toMatchObject({ ok: false });
  });

  it("refuses a wrong password without saying which half was wrong", async () => {
    await makeUser({ email: "a@miuegypt.edu.eg", password: "right-password" });
    const r = await login(form({ email: "a@miuegypt.edu.eg", password: "wrong-password" }));
    expect(r).toEqual({ ok: false, error: "That email and password don't match." });
  });

  it("gives the same answer for an unknown email", async () => {
    const r = await login(form({ email: "nobody@miuegypt.edu.eg", password: "whatever1" }));
    expect(r).toEqual({ ok: false, error: "That email and password don't match." });
  });

  it("keeps applicants and suspended accounts out", async () => {
    await makeUser({ email: "app@miuegypt.edu.eg", status: "applicant" });
    await makeUser({ email: "sus@miuegypt.edu.eg", status: "suspended" });
    const a = await login(form({ email: "app@miuegypt.edu.eg", password: "password123" }));
    const s = await login(form({ email: "sus@miuegypt.edu.eg", password: "password123" }));
    expect(a).toMatchObject({ ok: false, error: expect.stringMatching(/under review/) });
    expect(s).toMatchObject({ ok: false, error: expect.stringMatching(/suspended/) });
    expect(cookieJar.has(SESSION_COOKIE)).toBe(false);
  });

  it("signs a member in, sets the cookie and sends them to the dashboard", async () => {
    const u = await makeUser({ email: "m@miuegypt.edu.eg", role: "member" });
    const r = await login(form({ email: "  M@MIUEGYPT.EDU.EG ", password: "password123" }));
    expect(r).toEqual({ ok: true, redirectTo: "/dashboard" });

    const claims = await verifySession(cookieJar.get(SESSION_COOKIE)!);
    expect(claims).toMatchObject({ sub: String(u._id), role: "member", status: "active" });

    const fresh = await User.findById(u._id).lean();
    expect(fresh?.lastLoginAt).toBeInstanceOf(Date);
  });

  it("sends board members to /admin", async () => {
    await makeUser({ email: "h@miuegypt.edu.eg", role: "head" });
    const r = await login(form({ email: "h@miuegypt.edu.eg", password: "password123" }));
    expect(r).toEqual({ ok: true, redirectTo: "/admin" });
  });

  it("honours a same-site ?next= path", async () => {
    await makeUser({ email: "n@miuegypt.edu.eg" });
    const r = await login(
      form({ email: "n@miuegypt.edu.eg", password: "password123", next: "/dashboard/progress" }),
    );
    expect(r).toEqual({ ok: true, redirectTo: "/dashboard/progress" });
  });

  it.each([
    "//evil.example",
    "/\\evil.example",
    "https://evil.example",
    "/\t/evil.example",
    "/\n/evil.example",
    "/\r\n/evil.example",
  ])(
    "does not redirect off-site via next=%s",
    async (next) => {
      await makeUser({ email: "o@miuegypt.edu.eg" });
      const r = await login(form({ email: "o@miuegypt.edu.eg", password: "password123", next }));
      expect(r).toEqual({ ok: true, redirectTo: "/dashboard" });
    },
  );
});

describe("changePassword", () => {
  it("needs a session", async () => {
    expect(await changePassword("x", "new-password")).toMatchObject({ ok: false });
  });

  it("checks the current password and the new one's length", async () => {
    const u = await makeUser({ password: "old-password" });
    await signInAs(u);
    expect(await changePassword("old-password", "short")).toMatchObject({ ok: false });
    expect(await changePassword("not-it", "new-password")).toMatchObject({
      ok: false,
      error: "Your current password is wrong.",
    });
  });

  it("stores the new hash and clears the forced-change flag", async () => {
    const u = await makeUser({ password: "old-password" });
    await User.updateOne({ _id: u._id }, { mustChangePassword: true });
    await signInAs(u);
    expect(await changePassword("old-password", "brand-new-password")).toEqual({ ok: true });
    const fresh = await User.findById(u._id);
    expect(await verifyPassword("brand-new-password", fresh!.passwordHash)).toBe(true);
    expect(fresh!.mustChangePassword).toBe(false);
  });
});
