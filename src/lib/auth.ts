import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import {
  SESSION_COOKIE,
  SESSION_MAX_AGE,
  signSession,
  verifySession,
  type SessionPayload,
} from "@/lib/jwt";
import { isBoard, roleHas, type Permission, type Role } from "@/lib/constants";
import { connectDB } from "@/lib/db";
import { AuditLog, User } from "@/models";

export type { SessionPayload };

/* ── Passwords ─────────────────────────────────────────────── */

export function hashPassword(plain: string) {
  return bcrypt.hash(plain, 10);
}

export function verifyPassword(plain: string, hash: string) {
  return bcrypt.compare(plain, hash);
}

export function generateTempPassword() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
  let out = "";
  for (let i = 0; i < 12; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

/* ── Session ───────────────────────────────────────────────── */

export async function createSession(payload: SessionPayload) {
  const token = await signSession(payload);
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

export async function destroySession() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

export async function getSession(): Promise<SessionPayload | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return verifySession(token);
}

/* ── Guards ────────────────────────────────────────────────── */

export async function requireAuth() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.status !== "active") redirect("/login?error=inactive");
  return session;
}

export async function requireBoard() {
  const session = await requireAuth();
  if (!isBoard(session.role)) redirect("/dashboard?error=forbidden");
  return session;
}

export async function requirePermission(permission: Permission) {
  const session = await requireAuth();
  if (!roleHas(session.role, permission)) redirect("/admin?error=forbidden");
  return session;
}

/** Non-redirecting check, for server actions that return an error shape. */
export async function can(permission: Permission) {
  const session = await getSession();
  if (!session || session.status !== "active") return false;
  return roleHas(session.role, permission);
}

/**
 * `assertPermission` without the throw, for actions whose caller offers a
 * choice the viewer may not be allowed to make. An unpermitted call gets the
 * action's own message back rather than a runtime error over the whole page.
 */
export async function permittedSession(
  permission: Permission,
): Promise<SessionPayload | null> {
  const session = await getSession();
  if (!session || session.status !== "active") return null;
  return roleHas(session.role, permission) ? session : null;
}

export async function assertPermission(permission: Permission): Promise<SessionPayload> {
  const session = await getSession();
  if (!session || session.status !== "active") throw new Error("Not signed in.");
  if (!roleHas(session.role, permission)) {
    throw new Error("You do not have permission to do that.");
  }
  return session;
}

/* ── Full user record (when the session claims aren't enough) ─ */

export async function currentUser() {
  const session = await getSession();
  if (!session) return null;
  await connectDB();
  return User.findById(session.sub).populate("department").lean();
}

/* ── Audit ─────────────────────────────────────────────────── */

export async function audit(opts: {
  actor?: SessionPayload | null;
  action: string;
  entityType?: string;
  entityId?: string;
  summary?: string;
  before?: unknown;
  after?: unknown;
}) {
  try {
    await connectDB();
    await AuditLog.create({
      actor: opts.actor?.sub ?? null,
      actorName: opts.actor?.name ?? "system",
      action: opts.action,
      entityType: opts.entityType ?? "",
      entityId: opts.entityId ?? "",
      summary: opts.summary ?? "",
      before: opts.before ?? null,
      after: opts.after ?? null,
    });
  } catch {
    // Never let audit failures break the action itself.
  }
}

export function roleRankOf(role: Role) {
  return role;
}
