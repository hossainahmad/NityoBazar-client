import { NextResponse, type NextRequest } from "next/server";

import { buildLoginHref } from "@/lib/routes";

/** HttpOnly access-token cookie set by the Express auth API. */
export const ACCESS_COOKIE_NAME = "nb_access_token";

/**
 * Optimistic auth gate for customer/account routes. The presence of the access
 * cookie is only the first check — pages re-validate the session with the API
 * and redirect again if the cookie is missing, expired, revoked or tampered.
 * Role checks (customer vs manager/admin) happen server-side in each page.
 */
export function proxy(request: NextRequest) {
  const hasSessionCookie = Boolean(request.cookies.get(ACCESS_COOKIE_NAME)?.value);
  if (hasSessionCookie) return NextResponse.next();

  const { pathname, search } = request.nextUrl;
  const loginUrl = new URL(buildLoginHref(`${pathname}${search}`), request.url);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: [
    "/products/:path*",
    "/cart",
    "/checkout/:path*",
    "/dashboard/:path*",
    "/manager/:path*",
    "/admin/:path*",
  ],
};
