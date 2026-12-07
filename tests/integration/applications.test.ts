import { beforeEach, describe, expect, it } from "vitest";
import { decideApplication, submitApplication } from "@/app/actions/applications";
import { login } from "@/app/actions/auth";
import { Application, AuditLog, Badge, Department, Settings, User, UserBadge } from "@/models";
import { validApplication } from "../fixtures";
import { makeUser, signInAs } from "./helpers";

let deptId = "";

beforeEach(async () => {
  const dept = await Department.create({ slug: "hr", name: "HR" });
  deptId = String(dept._id);
  await Badge.create([
    { slug: "new-recruit", name: "New Recruit", rarity: "common" },
    { slug: "founding-member", name: "Founding Member", rarity: "legendary" },
  ]);
});

/** The form sends department ids as its choices. */
const apply = (over: Parameters<typeof validApplication>[0] = {}) =>
  submitApplication(validApplication({ choice1: deptId, ...over }));

describe("submitApplication", () => {
  it("rejects invalid input before touching the database", async () => {
    const r = await apply({ email: "x@gmail.com" });
    expect(r).toMatchObject({ ok: false, error: expect.stringMatching(/university email/) });
    expect(await Application.countDocuments()).toBe(0);
  });

  it("stores the application and an inactive applicant account", async () => {
    const r = await apply();
    expect(r).toMatchObject({ ok: true, reference: expect.stringMatching(/^AX-/) });

    const app = await Application.findOne({ email: "test.applicant@miuegypt.edu.eg" }).lean();
    expect(app).toMatchObject({ stage: "new", decision: "pending", choice1: expect.anything() });

    const user = await User.findById(app!.user).lean();
    expect(user).toMatchObject({ status: "applicant", role: "member" });
    // Never the plain password
    expect(user!.passwordHash).not.toContain("a-good-password");
  });

  it("refuses a second pending application with the same email or student ID", async () => {
    await apply();
    const byEmail = await apply({ studentId: "other-id" });
    const byId = await apply({ email: "someone.else@miuegypt.edu.eg" });
    expect(byEmail).toMatchObject({ ok: false });
    expect(byId).toMatchObject({ ok: false });
    expect(await Application.countDocuments()).toBe(1);
  });

  it.each(["suspended", "alumni", "deactivated"])(
    "answers a %s account's email with a message, not a crash",
    async (status) => {
      await makeUser({ email: "test.applicant@miuegypt.edu.eg", status });
      const r = await apply();
      expect(r).toMatchObject({ ok: false, error: expect.stringMatching(/already has an ActiveX account/) });
      expect(await Application.countDocuments()).toBe(0);
    },
  );

  it("respects applications being closed", async () => {
    await Settings.create({ key: "global", applicationsOpen: false });
    const r = await apply();
    expect(r).toMatchObject({ ok: false, error: expect.stringMatching(/closed/) });
  });

  it("an applicant cannot log in yet", async () => {
    await apply();
    const f = new FormData();
    f.set("email", "test.applicant@miuegypt.edu.eg");
    f.set("password", "a-good-password");
    expect(await login(f)).toMatchObject({ ok: false, error: expect.stringMatching(/under review/) });
  });
});

describe("decideApplication", () => {
  it("requires the applications.decide permission", async () => {
    const member = await makeUser({ role: "member" });
    await signInAs(member);
    await expect(decideApplication("000000000000000000000000", "accepted")).rejects.toThrow(
      /permission/,
    );
  });

  it("insists on a reason when rejecting", async () => {
    const head = await makeUser({ role: "head" });
    await signInAs(head);
    await apply();
    const app = await Application.findOne();
    const r = await decideApplication(String(app!._id), "rejected", "  ");
    expect(r).toMatchObject({ ok: false, error: expect.stringMatching(/reason/) });
  });

  it("accepting activates the account, files them in a department, grants badges and audits", async () => {
    const head = await makeUser({ role: "head" });
    await signInAs(head);
    await apply();
    const app = await Application.findOne();

    const r = await decideApplication(String(app!._id), "accepted", "", deptId);
    expect(r).toMatchObject({ ok: true });

    const user = await User.findById(app!.user).lean();
    expect(user).toMatchObject({ status: "active", membership: "department" });
    expect(String(user!.department)).toBe(deptId);
    expect(await UserBadge.countDocuments({ user: user!._id })).toBe(2);
    expect(await AuditLog.countDocuments({ action: "application.accepted" })).toBe(1);

    // and now they can log in with the password they chose
    const f = new FormData();
    f.set("email", "test.applicant@miuegypt.edu.eg");
    f.set("password", "a-good-password");
    expect(await login(f)).toMatchObject({ ok: true, redirectTo: "/dashboard" });
  });

  it("accepting as a delegate leaves them without a department", async () => {
    const head = await makeUser({ role: "head" });
    await signInAs(head);
    await apply();
    const app = await Application.findOne();

    await decideApplication(String(app!._id), "accepted", "", undefined, "delegate");
    const user = await User.findById(app!.user).lean();
    expect(user).toMatchObject({ status: "active", membership: "delegate", department: null });
  });

  it("refuses to accept with no department, and changes nothing", async () => {
    const head = await makeUser({ role: "head" });
    await signInAs(head);
    await apply();
    const app = await Application.findOne();
    // No department chosen anywhere: not on the form, not by the reviewer.
    await Application.updateOne({ _id: app!._id }, { choice1: null, assignedDepartment: null });

    const r = await decideApplication(String(app!._id), "accepted");
    expect(r).toMatchObject({ ok: false, error: expect.stringMatching(/Pick a department/) });

    // Before the fix the application said "accepted" while the account stayed
    // an applicant who could not log in.
    expect((await Application.findById(app!._id).lean())?.decision).toBe("pending");
    expect((await User.findById(app!.user).lean())?.status).toBe("applicant");
    expect(await AuditLog.countDocuments({ action: "application.accepted" })).toBe(0);
  });

  it("reversing an acceptance puts the account back to applicant", async () => {
    const head = await makeUser({ role: "head" });
    await signInAs(head);
    await apply();
    const app = await Application.findOne();

    await decideApplication(String(app!._id), "accepted", "", deptId);
    await decideApplication(String(app!._id), "rejected", "Changed our minds");
    const user = await User.findById(app!.user).lean();
    expect(user).toMatchObject({ status: "applicant", department: null });
  });
});
