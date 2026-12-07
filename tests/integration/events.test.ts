import { describe, expect, it } from "vitest";
import {
  cancelRegistration,
  checkInWithEventCode,
  registerForEvent,
} from "@/app/actions/events";
import { Attendance, ClubEvent, Registration, User, XpLedger } from "@/models";
import { makeUser, signInAs } from "./helpers";

async function makeEvent(over: Record<string, unknown> = {}) {
  return ClubEvent.create({
    title: "Football Training",
    slug: `football-${Math.random().toString(36).slice(2, 8)}`,
    type: "training",
    status: "published",
    startsAt: new Date(Date.now() + 2 * 86400000),
    capacity: 0,
    xpValue: 50,
    ...over,
  });
}

describe("registerForEvent", () => {
  it("needs a session", async () => {
    const e = await makeEvent();
    expect(await registerForEvent(String(e._id))).toMatchObject({ ok: false, error: expect.stringMatching(/log in/i) });
  });

  it("refuses drafts and closed registration", async () => {
    const u = await makeUser();
    await signInAs(u);
    const draft = await makeEvent({ status: "draft" });
    const closed = await makeEvent({ registrationClosesAt: new Date(Date.now() - 1000) });
    expect(await registerForEvent(String(draft._id))).toMatchObject({ ok: false });
    expect(await registerForEvent(String(closed._id))).toMatchObject({
      ok: false,
      error: "Registration has closed.",
    });
  });

  it("registers once, and refuses a double registration", async () => {
    const u = await makeUser();
    await signInAs(u);
    const e = await makeEvent();
    expect(await registerForEvent(String(e._id))).toMatchObject({ ok: true, message: "You're in." });
    expect(await registerForEvent(String(e._id))).toMatchObject({
      ok: false,
      error: "You are already registered.",
    });
  });

  it("waitlists past capacity and promotes the next person when a spot frees up", async () => {
    const e = await makeEvent({ capacity: 1 });
    const [first, second, third] = await Promise.all([makeUser(), makeUser(), makeUser()]);

    await signInAs(first);
    expect(await registerForEvent(String(e._id))).toMatchObject({ ok: true, message: "You're in." });

    await signInAs(second);
    expect(await registerForEvent(String(e._id))).toMatchObject({
      ok: true,
      message: expect.stringMatching(/waitlist/),
    });
    await signInAs(third);
    await registerForEvent(String(e._id));

    await signInAs(first);
    expect(await cancelRegistration(String(e._id))).toMatchObject({ ok: true });

    const regs = await Registration.find({ event: e._id }).lean();
    const status = (id: unknown) => regs.find((r) => String(r.user) === String(id))?.status;
    expect(status(first._id)).toBe("cancelled");
    expect(status(second._id)).toBe("registered");
    expect(status(third._id)).toBe("waitlisted");
  });
});

describe("registerForEvent under a rush", () => {
  it("never seats more people than the event holds", async () => {
    const e = await makeEvent({ capacity: 3 });
    const users = await Promise.all(Array.from({ length: 10 }, () => makeUser()));

    // All ten in flight at once, each under its own session.
    const calls: Promise<unknown>[] = [];
    for (const u of users) {
      await signInAs(u);
      calls.push(registerForEvent(String(e._id)));
    }
    await Promise.all(calls);

    expect(await Registration.countDocuments({ event: e._id, status: "registered" })).toBe(3);
    expect(await Registration.countDocuments({ event: e._id, status: "waitlisted" })).toBe(7);
  });
});

describe("checkInWithEventCode", () => {
  it("rejects an unknown code", async () => {
    const u = await makeUser();
    await signInAs(u);
    expect(await checkInWithEventCode("NOPE")).toMatchObject({ ok: false });
  });

  it("refuses outside the check-in window", async () => {
    const u = await makeUser();
    await signInAs(u);
    await makeEvent({ checkInCode: "LATER1" }); // starts in two days
    expect(await checkInWithEventCode("later1")).toMatchObject({
      ok: false,
      error: expect.stringMatching(/not open/),
    });
  });

  it("checks in once, awards XP and counts attendance", async () => {
    const u = await makeUser();
    await signInAs(u);
    const e = await makeEvent({
      checkInCode: "NOW123",
      startsAt: new Date(Date.now() - 10 * 60000),
      endsAt: new Date(Date.now() + 50 * 60000),
      xpValue: 75,
    });

    expect(await checkInWithEventCode(" now123 ")).toMatchObject({ ok: true });
    expect(await checkInWithEventCode("NOW123")).toMatchObject({
      ok: false,
      error: "Already checked in.",
    });

    expect(await Attendance.countDocuments({ event: e._id, user: u._id })).toBe(1);
    const reg = await Registration.findOne({ event: e._id, user: u._id }).lean();
    expect(reg?.status).toBe("attended");
    const fresh = await User.findById(u._id).lean();
    expect(fresh).toMatchObject({ attendanceCount: 1, xpLifetime: 75, xpSeason: 75 });
    expect(await XpLedger.countDocuments({ user: u._id, amount: 75 })).toBe(1);
  });

  it("refuses events that don't take attendance", async () => {
    const u = await makeUser();
    await signInAs(u);
    await makeEvent({
      checkInCode: "NOATT1",
      tracksAttendance: false,
      startsAt: new Date(),
    });
    expect(await checkInWithEventCode("NOATT1")).toMatchObject({ ok: false });
  });
});
