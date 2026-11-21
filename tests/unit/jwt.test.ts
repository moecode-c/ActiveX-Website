import { SignJWT } from "jose";
import { afterEach, describe, expect, it, vi } from "vitest";
import { signSession, verifySession } from "@/lib/jwt";
import { session } from "../fixtures";

describe("session JWT", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("round-trips the payload", async () => {
    const token = await signSession(session({ role: "head", department: "dept-1" }));
    const back = await verifySession(token);
    expect(back).toMatchObject({ role: "head", department: "dept-1", username: "test.user" });
    expect((back as { iss?: string } | null)?.iss).toBe("activex");
  });

  it("rejects a tampered token", async () => {
    const token = await signSession(session());
    const [h, p, s] = token.split(".");
    const forged = Buffer.from(
      JSON.stringify({ ...JSON.parse(Buffer.from(p, "base64url").toString()), role: "dev" }),
    ).toString("base64url");
    expect(await verifySession(`${h}.${forged}.${s}`)).toBeNull();
  });

  it("rejects a token signed with another secret", async () => {
    const other = new TextEncoder().encode("some-other-secret-entirely-xxxxxxx");
    const token = await new SignJWT({ ...session(), role: "dev" })
      .setProtectedHeader({ alg: "HS256" })
      .setIssuer("activex")
      .setExpirationTime("1h")
      .sign(other);
    expect(await verifySession(token)).toBeNull();
  });

  it("rejects a token from another issuer", async () => {
    const key = new TextEncoder().encode(process.env.AUTH_SECRET!);
    const token = await new SignJWT({ ...session() })
      .setProtectedHeader({ alg: "HS256" })
      .setIssuer("someone-else")
      .setExpirationTime("1h")
      .sign(key);
    expect(await verifySession(token)).toBeNull();
  });

  it("rejects an expired token", async () => {
    const key = new TextEncoder().encode(process.env.AUTH_SECRET!);
    const token = await new SignJWT({ ...session() })
      .setProtectedHeader({ alg: "HS256" })
      .setIssuer("activex")
      .setExpirationTime(Math.floor(Date.now() / 1000) - 60)
      .sign(key);
    expect(await verifySession(token)).toBeNull();
  });

  it("rejects garbage", async () => {
    expect(await verifySession("not.a.jwt")).toBeNull();
  });

  it("refuses to sign with a missing or short secret", async () => {
    vi.stubEnv("AUTH_SECRET", "short");
    await expect(signSession(session())).rejects.toThrow(/AUTH_SECRET/);
  });
});
