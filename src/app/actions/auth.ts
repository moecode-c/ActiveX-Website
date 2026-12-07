"use server";

import { redirect } from "next/navigation";
import { connectDB, hasDB } from "@/lib/db";
import { User } from "@/models";
import {
  createSession,
  destroySession,
  verifyPassword,
  hashPassword,
  getSession,
} from "@/lib/auth";
import type { Role } from "@/lib/constants";

export type AuthResult = { ok: true; redirectTo: string } | { ok: false; error: string };

export async function login(formData: FormData): Promise<AuthResult> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const next = String(formData.get("next") ?? "");

  if (!email || !password) return { ok: false, error: "Enter your email and password." };

  if (!hasDB()) {
    return {
      ok: false,
      error:
        "The database is not connected yet. Add MONGODB_URI to .env.local and run `npm run seed` to create accounts.",
    };
  }

  await connectDB();
  const user = await User.findOne({ email }).populate("department", "name slug");

  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    return { ok: false, error: "That email and password don't match." };
  }

  if (user.status === "applicant") {
    return {
      ok: false,
      error: "Your application is still under review. You'll be able to log in once it's accepted.",
    };
  }
  if (user.status === "suspended") {
    return { ok: false, error: "This account is suspended. Speak to a board member." };
  }
  if (user.status !== "active") {
    return { ok: false, error: "This account is not active." };
  }

  user.lastLoginAt = new Date();
  await user.save();

  await createSession({
    sub: String(user._id),
    name: user.name,
    username: user.username,
    role: user.role as Role,
    department: user.department ? String((user.department as { _id: unknown })._id) : null,
    status: user.status,
    avatar: user.avatar || undefined,
  });

  const target = isSameSitePath(next)
    ? next
    : user.role === "member"
      ? "/dashboard"
      : "/admin";
  return { ok: true, redirectTo: target };
}

/**
 * `next` comes from the URL, so anyone can write it. "//evil.example" and
 * "/\evil.example" both start with a slash but browsers read them as another
 * host, which would turn the login page into a redirect off the site. So do
 * "/\t/evil.example" and friends: browsers drop tabs and newlines from a URL
 * before reading it. Anything with a backslash, whitespace or a control
 * character is refused outright rather than second-guessing the parser.
 */
function isSameSitePath(next: string) {
  return (
    next.startsWith("/") &&
    !next.startsWith("//") &&
    !/[\\\s\x00-\x1f\x7f]/.test(next)
  );
}

export async function logout() {
  await destroySession();
  redirect("/");
}

export async function changePassword(
  currentPassword: string,
  newPassword: string,
): Promise<{ ok: boolean; error?: string }> {
  if (!hasDB()) return { ok: false, error: "Database not connected." };
  const session = await getSession();
  if (!session) return { ok: false, error: "Not signed in." };
  if (newPassword.length < 8) {
    return { ok: false, error: "Your new password must be at least 8 characters." };
  }

  await connectDB();
  const user = await User.findById(session.sub);
  if (!user) return { ok: false, error: "Account not found." };
  if (!(await verifyPassword(currentPassword, user.passwordHash))) {
    return { ok: false, error: "Your current password is wrong." };
  }

  user.passwordHash = await hashPassword(newPassword);
  user.mustChangePassword = false;
  await user.save();
  return { ok: true };
}
