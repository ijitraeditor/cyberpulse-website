import { NextResponse } from "next/server";
import { auth } from "@/auth";

// Next.js 16 "proxy" (formerly middleware): gate /admin/* behind a session.
// Role checks happen in requireRole(); this is only the login redirect.
export default auth((req) => {
  const { pathname, search } = req.nextUrl;
  if (pathname === "/admin/login" || req.auth) return NextResponse.next();
  // Server actions check the role themselves. Redirecting one here would replace
  // the screen, and lose what was typed, instead of showing "session expired".
  if (req.method === "POST" && req.headers.has("next-action")) return NextResponse.next();
  const url = new URL("/admin/login", req.nextUrl);
  url.searchParams.set("next", pathname + search);
  return NextResponse.redirect(url);
});

export const config = { matcher: ["/admin/:path*"] };
