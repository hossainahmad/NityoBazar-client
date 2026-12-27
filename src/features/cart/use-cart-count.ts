"use client";

/**
 * Returns the number of items in the signed-in customer's cart for the navbar
 * badge.
 *
 * Phase 2 foundation: the cart API arrives in Phase 5. This hook is the single
 * integration point consumed by the header; Phase 5 replaces the body with a
 * TanStack Query subscription to the server cart summary (same query key that
 * cart mutations invalidate) so the badge updates dynamically everywhere.
 */
export function useCartCount(): number {
  return 0;
}
