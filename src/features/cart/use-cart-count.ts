"use client";

import { useQuery } from "@tanstack/react-query";

import { fetchCart } from "@/features/cart/cart-api";
import { queryKeys } from "@/lib/query-keys";
import { useAuth } from "@/providers/auth-provider";

/**
 * Returns the total quantity in the signed-in customer's server cart for the
 * header badge. Uses the same query key as every cart mutation so the count
 * updates everywhere after add/update/remove/clear/checkout.
 */
export function useCartCount(): number {
  const { user, status } = useAuth();
  const enabled = status === "authenticated" && user?.role === "customer";

  const query = useQuery({
    queryKey: queryKeys.cart,
    queryFn: ({ signal }) => fetchCart(signal),
    enabled,
    staleTime: 30_000,
    retry: false,
  });

  return enabled ? (query.data?.summary.itemCount ?? 0) : 0;
}
