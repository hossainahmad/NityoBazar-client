import { NextResponse, type NextRequest } from "next/server";

import { buildLoginHref } from "@/lib/routes";

/** HttpOnly access-token cookie set by the Express auth API. */
export const ACCESS_COOKIE_NAME = "nb_access_token";

/**
 * Optimistic auth gate for routes that require an account (product details).
 * The presence of the access cookie is only the first check — the page itself
 * validates the session with the API and redirects again if the cookie is
 * missing, expired, revoked or tampered with.
 */
export function proxy(request: NextRequest) {
  const hasSessionCookie = Boolean(request.cookies.get(ACCESS_COOKIE_NAME)?.value);
  if (hasSessionCookie) return NextResponse.next();

  const { pathname, search } = request.nextUrl;
  const loginUrl = new URL(buildLoginHref(`${pathname}${search}`), request.url);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: ["/products/:path*"],
};
