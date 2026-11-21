import { describe, expect, it } from "vitest";
import { applicationSchema } from "@/lib/application-schema";
import { validApplication } from "../fixtures";

function firstError(input: unknown) {
  const r = applicationSchema.safeParse(input);
  return r.success ? null : r.error.issues[0]?.message;
}

describe("applicationSchema", () => {
  it("accepts a complete application", () => {
    expect(applicationSchema.safeParse(validApplication()).success).toBe(true);
  });

  it("fills defaults for optional fields", () => {
    const r = applicationSchema.parse(validApplication({ choice2: undefined, skills: undefined }));
    expect(r.choice2).toBe("");
    expect(r.skills).toEqual([]);
    expect(r.openToDelegate).toBe(true);
  });

  it("requires a university email", () => {
    expect(firstError(validApplication({ email: "someone@gmail.com" }))).toMatch(/university email/);
  });

  it("accepts the university domain in any case", () => {
    expect(firstError(validApplication({ email: "Ziad.Nabil@MIUEGYPT.EDU.EG" }))).toBeNull();
  });

  it("rejects a short password", () => {
    expect(firstError(validApplication({ password: "1234567" }))).toMatch(/8 characters/);
  });

  it("requires a real motivation", () => {
    expect(firstError(validApplication({ whyActiveX: "because" }))).toMatch(/20 characters/);
  });

  it("requires the code of conduct to be accepted", () => {
    expect(firstError(validApplication({ agreedToConduct: false as true }))).toMatch(/code of conduct/);
  });

  it("coerces numeric strings from form inputs", () => {
    const r = applicationSchema.parse(validApplication({ hoursPerWeek: "6" as unknown as number }));
    expect(r.hoursPerWeek).toBe(6);
  });

  it("bounds hours per week", () => {
    expect(applicationSchema.safeParse(validApplication({ hoursPerWeek: 61 })).success).toBe(false);
  });
});
