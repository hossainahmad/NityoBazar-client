import type { UserRole } from "@/types/auth";

export const ROUTES = {
  home: "/",
  shop: "/shop",
  cart: "/cart",
  login: "/login",
  register: "/register",
  designSystem: "/design-system",
} as const;

/** Public product detail route. */
export function getProductPath(slug: string): string {
  return `/products/${encodeURIComponent(slug)}`;
}

/** Public store profile route. */
export function getStorePath(slug: string): string {
  return `/stores/${encodeURIComponent(slug)}`;
}

/** Role-specific landing page after login. */
export function getDashboardPath(role: UserRole): string {
  switch (role) {
    case "admin":
      return "/admin";
    case "manager":
      return "/manager";
    case "customer":
    default:
      return "/dashboard";
  }
}

/**
 * Accepts only same-origin relative paths to prevent open-redirect attacks via
 * `?next=` parameters (rejects `//evil.com`, `https://…`, backslashes, etc.).
 */
export function getSafeRedirectPath(value: string | null | undefined): string | null {
  if (!value) return null;

  const candidate = value.trim();
  if (!candidate.startsWith("/") || candidate.startsWith("//") || candidate.startsWith("/\\")) {
    return null;
  }
  if (candidate.includes("\\") || /[\u0000-\u001f]/.test(candidate)) {
    return null;
  }
  // Avoid loops back into auth pages.
  if (candidate === "/login" || candidate.startsWith("/login?") || candidate.startsWith("/register")) {
    return null;
  }

  return candidate;
}

/** Builds a login URL that returns the visitor to `nextPath` after authentication. */
export function buildLoginHref(nextPath?: string | null): string {
  const safeNext = getSafeRedirectPath(nextPath);
  return safeNext ? `${ROUTES.login}?next=${encodeURIComponent(safeNext)}` : ROUTES.login;
}
