import type { UserRole } from "@/types/auth";

export const ROUTES = {
  home: "/",
  shop: "/shop",
  cart: "/cart",
  checkout: "/checkout",
  login: "/login",
  register: "/register",
  forgotPassword: "/forgot-password",
  resetPassword: "/reset-password",
  dashboard: "/dashboard",
  orders: "/dashboard/orders",
  profile: "/dashboard/profile",
  manager: "/manager",
  managerStore: "/manager/store",
  managerProductNew: "/manager/products/new",
  managerOrders: "/manager/orders",
  managerProfile: "/manager/profile",
  admin: "/admin",
  adminManagers: "/admin/managers",
  adminStores: "/admin/stores",
  adminCategories: "/admin/categories",
  adminTransactions: "/admin/transactions",
  adminProfile: "/admin/profile",
  designSystem: "/design-system",
} as const;

export type PaymentOutcome = "success" | "fail" | "cancel";

/** Order detail route inside the customer dashboard. */
export function getOrderPath(orderId: string): string {
  return `/dashboard/orders/${encodeURIComponent(orderId)}`;
}

/** Product edit route inside the manager workspace. */
export function getManagerProductEditPath(productId: string): string {
  return `/manager/products/${encodeURIComponent(productId)}/edit`;
}

/** Order detail route inside the manager workspace. */
export function getManagerOrderPath(orderId: string): string {
  return `/manager/orders/${encodeURIComponent(orderId)}`;
}

/** Client payment-result route reached after returning from Stripe Checkout. */
export function getPaymentResultPath(outcome: PaymentOutcome, paymentNumber?: string | null): string {
  const base = `/checkout/payment/${outcome}`;
  return paymentNumber ? `${base}?payment=${encodeURIComponent(paymentNumber)}` : base;
}

/** Public product detail route. */
export function getProductPath(slug: string): string {
  return `/products/${encodeURIComponent(slug)}`;
}

/** Public store profile route. */
export function getStorePath(slug: string): string {
  return `/stores/${encodeURIComponent(slug)}`;
}

/** Role-specific account profile route. */
export function getProfilePath(role: UserRole): string {
  switch (role) {
    case "admin":
      return ROUTES.adminProfile;
    case "manager":
      return ROUTES.managerProfile;
    case "customer":
    default:
      return ROUTES.profile;
  }
}

/** Role-specific landing page after login. */
export function getDashboardPath(role: UserRole): string {
  switch (role) {
    case "admin":
      return ROUTES.admin;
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

/** Builds a registration URL that preserves a safe intended route. */
export function buildRegisterHref(nextPath?: string | null): string {
  const safeNext = getSafeRedirectPath(nextPath);
  return safeNext ? `${ROUTES.register}?next=${encodeURIComponent(safeNext)}` : ROUTES.register;
}
