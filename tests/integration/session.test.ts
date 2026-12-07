import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { setMemberStatus } from "@/app/actions/members";
import { GET as sessionEnded } from "@/app/api/session/ended/route";
import { assertPermission, getSession, requireAuth } from "@/lib/auth";
import { SESSION_COOKIE } from "@/lib/jwt";
import { User } from "@/models";
import { cookieJar, makeUser, signInAs } from "./helpers";

/*
 * A login cookie lasts 30 days, but what it lets you do has to follow the
 * account as it is now: suspended, removed or demoted takes effect on the
 * next request, not at the next login.
 */

async function cookieFor(user: Parameters<typeof signInAs>[0]) {
  await signInAs(user);
  return cookieJar.get(SESSION_COOKIE)!;
}

describe("a session follows the live account", () => {
  it("ends when an admin suspends the member", async () => {
    const admin = await makeUser({ role: "dev" });
    const member = await makeUser();
    const memberCookie = await cookieFor(member);
    expect(await getSession()).toMatchObject({ sub: String(member._id) });

    await signInAs(admin);
    expect(await setMemberStatus(String(member._id), "suspended")).toMatchObject({ ok: true });

    cookieJar.set(SESSION_COOKIE, memberCookie);
    expect(await getSession()).toBeNull();
    await expect(requireAuth()).rejects.toMatchObject({ url: "/api/session/ended" });
  });

  it.each(["deactivated", "alumni"])("ends when the account becomes %s", async (status) => {
    const member = await makeUser();
    await signInAs(member);
    await User.updateOne({ _id: member._id }, { status });
    expect(await getSession()).toBeNull();
  });

  it("ends when the account is deleted", async () => {
    const member = await makeUser();
    await signInAs(member);
    await User.deleteOne({ _id: member._id });
    expect(await getSession()).toBeNull();
  });

  it("loses board powers the moment a board member is demoted", async () => {
    const head = await makeUser({ role: "dev" });
    await signInAs(head);
    await expect(assertPermission("members.suspend")).resolves.toMatchObject({ role: "dev" });

    await User.updateOne({ _id: head._id }, { role: "member" });
    await expect(assertPermission("members.suspend")).rejects.toThrow(/permission/);
    expect(await getSession()).toMatchObject({ role: "member" });
  });

  it("gains a promotion without logging in again", async () => {
    const member = await makeUser();
    await signInAs(member);
    await User.updateOne({ _id: member._id }, { role: "dev" });
    expect(await getSession()).toMatchObject({ role: "dev" });
  });

  it("sends a signed-out visitor to the login page, not the cookie cleaner", async () => {
    await expect(requireAuth()).rejects.toMatchObject({ url: "/login" });
  });
});

describe("GET /api/session/ended", () => {
  const req = () => new NextRequest("http://localhost/api/session/ended");

  it("clears a dead cookie and shows the login page with a note", async () => {
    const member = await makeUser();
    await signInAs(member);
    await User.updateOne({ _id: member._id }, { status: "suspended" });

    const res = await sessionEnded(req());
    expect(res.headers.get("location")).toBe("http://localhost/login?error=inactive");
    expect(res.headers.get("set-cookie")).toMatch(new RegExp(`${SESSION_COOKIE}=;`));
  });

  it("leaves a live session alone, so a link from elsewhere can't sign anyone out", async () => {
    await signInAs(await makeUser());
    const res = await sessionEnded(req());
    expect(res.headers.get("location")).toBe("http://localhost/dashboard");
    expect(res.headers.get("set-cookie")).toBeNull();
  });
});
