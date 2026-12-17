import { NextResponse, type NextRequest } from "next/server";
import { httpsHeaders } from "@/lib/security-headers";

// Runs before every page and API request (not the built JS/CSS files).
//
// 1. HTTPS-only headers. They depend on where the site is served, which is only known when the
//    server starts (SITE_URL), not when the image is built, so they are set here rather than in
//    next.config.ts (whose headers are fixed at build time). D-21.
// 2. A quick, optimistic sign-in check: private pages redirect to /login when there is no
//    session cookie at all. The real checks (valid session, role, ownership) happen in the pages
//    and API routes via lib/server/auth, so a forged cookie gets nothing.
const COOKIE_NAMES = ["tth_session", "__Host-tth_session"];
const PRIVATE = [/^\/trips(\/|$)/, /^\/advisor(\/|$)/, /^\/account(\/|$)/];

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  let response: NextResponse;
  if (PRIVATE.some((p) => p.test(pathname)) && !COOKIE_NAMES.some((n) => request.cookies.has(n))) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = `?next=${encodeURIComponent(pathname + search)}`;
    response = NextResponse.redirect(url);
  } else {
    response = NextResponse.next();
  }
  for (const [key, value] of Object.entries(httpsHeaders(process.env.SITE_URL, process.env.NODE_ENV !== "production"))) response.headers.set(key, value);
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image).*)"],
};
