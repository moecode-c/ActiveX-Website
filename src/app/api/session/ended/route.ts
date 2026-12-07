import { NextResponse, type NextRequest } from "next/server";
import { getSession } from "@/lib/auth";
import { SESSION_COOKIE } from "@/lib/jwt";

/**
 * Where a page sends a login cookie that no longer opens a session: the
 * account was suspended, deactivated or removed after logging in. Clears the
 * cookie and shows the login page with a note.
 *
 * It only ever clears a cookie that is already dead, so a link to it from
 * another site can't sign anyone out.
 */
export async function GET(req: NextRequest) {
  if (await getSession()) {
    return NextResponse.redirect(new URL("/dashboard", req.url));
  }
  const res = NextResponse.redirect(new URL("/login?error=inactive", req.url));
  res.cookies.delete(SESSION_COOKIE);
  return res;
}
