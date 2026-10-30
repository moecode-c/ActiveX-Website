import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySession } from "@/lib/jwt";
import { ROLE_RANK } from "@/lib/constants";

const PROTECTED = ["/dashboard", "/admin", "/trivia"];
const BOARD_ONLY = ["/admin"];
/**
 * Pages only a signed-out visitor has a use for. The pages redirect on their
 * own as well, but only after their loading skeleton has streamed in, so a
 * member following a "Join" link saw that page flash up and then bounce.
 */
const SIGNED_OUT_ONLY = ["/join", "/login"];

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  const token = req.cookies.get(SESSION_COOKIE)?.value;

  if (SIGNED_OUT_ONLY.includes(pathname)) {
    const session = token ? await verifySession(token) : null;
    if (session?.status !== "active") return NextResponse.next();
    const url = req.nextUrl.clone();
    url.pathname = "/dashboard";
    url.search = "";
    return NextResponse.redirect(url);
  }

  const needsAuth = PROTECTED.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  if (!needsAuth) return NextResponse.next();

  const session = token ? await verifySession(token) : null;

  if (!session || session.status !== "active") {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  const isBoardRoute = BOARD_ONLY.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  if (isBoardRoute && ROLE_RANK[session.role] < ROLE_RANK.co_head) {
    const url = req.nextUrl.clone();
    url.pathname = "/dashboard";
    url.searchParams.set("error", "forbidden");
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/admin/:path*", "/trivia/:path*", "/join", "/login"],
};
