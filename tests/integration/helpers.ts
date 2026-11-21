import { SESSION_COOKIE, signSession } from "@/lib/jwt";
import type { Role } from "@/lib/constants";

/** What the mocked `cookies()` reads and writes. Cleared before every test. */
export const cookieJar = new Map<string, string>();

let seq = 0;

/** Creates an account straight in the database. */
export async function makeUser(
  over: Partial<{
    name: string;
    email: string;
    username: string;
    password: string;
    role: Role;
    status: string;
    department: unknown;
  }> = {},
) {
  const { User } = await import("@/models");
  const { connectDB } = await import("@/lib/db");
  const { hashPassword } = await import("@/lib/auth");
  await connectDB();
  const n = ++seq;
  return User.create({
    name: over.name ?? `User ${n}`,
    username: over.username ?? `user.${n}.${Date.now()}`,
    email: over.email ?? `user${n}.${Date.now()}@miuegypt.edu.eg`,
    passwordHash: await hashPassword(over.password ?? "password123"),
    role: over.role ?? "member",
    status: over.status ?? "active",
    department: over.department ?? null,
    qrCode: `AX-TEST-${n}-${Date.now()}`,
  });
}

/** Puts a signed session cookie in the jar, as if the user had logged in. */
export async function signInAs(user: {
  _id: unknown;
  name: string;
  username: string;
  role: string;
  status: string;
}) {
  cookieJar.set(
    SESSION_COOKIE,
    await signSession({
      sub: String(user._id),
      name: user.name,
      username: user.username,
      role: user.role as Role,
      department: null,
      status: user.status,
    }),
  );
}
