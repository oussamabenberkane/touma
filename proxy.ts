import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";
import { negotiateLocale } from "@/lib/i18n/negotiate";

const openAdminPages = new Set(["/admin/connexion", "/admin/bienvenue"]);

/**
 * `/` goes to the visitor's language. Admin pages without a session cookie go to
 * the sign-in page. That is a shortcut, not the lock: every admin page, action
 * and upload checks the session itself.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname.startsWith("/admin")) {
    // A save after the session has ended goes on to the action, which refuses it and says why.
    const isPageView = request.method === "GET" || request.method === "HEAD";
    if (!isPageView || openAdminPages.has(pathname) || getSessionCookie(request)) return NextResponse.next();
    return NextResponse.redirect(new URL("/admin/connexion", request.url));
  }
  const locale = negotiateLocale(request.headers.get("accept-language"));
  const response = NextResponse.redirect(new URL(`/${locale}`, request.url));
  response.headers.set("Vary", "Accept-Language");
  return response;
}

export const config = { matcher: ["/", "/admin/:path*"] };
