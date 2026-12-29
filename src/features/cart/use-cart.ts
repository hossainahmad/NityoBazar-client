"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  addCartItemRequest,
  clearCartRequest,
  fetchCart,
  removeCartItemRequest,
  updateCartItemRequest,
} from "@/features/cart/cart-api";
import { queryKeys } from "@/lib/query-keys";

export function useCartQuery(options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: queryKeys.cart,
    queryFn: ({ signal }) => fetchCart(signal),
    enabled: options.enabled ?? true,
    staleTime: 30_000,
    retry: false,
  });
}

export function useAddToCart() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ productId, quantity = 1 }: { productId: string; quantity?: number }) =>
      addCartItemRequest(productId, quantity),
    onSuccess: (cart) => {
      queryClient.setQueryData(queryKeys.cart, cart);
    },
  });
}

export function useUpdateCartItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ productId, quantity }: { productId: string; quantity: number }) =>
      updateCartItemRequest(productId, quantity),
    onSuccess: (cart) => {
      queryClient.setQueryData(queryKeys.cart, cart);
    },
    onError: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.cart });
    },
  });
}

export function useRemoveCartItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (productId: string) => removeCartItemRequest(productId),
    onSuccess: (cart) => {
      queryClient.setQueryData(queryKeys.cart, cart);
    },
    onError: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.cart });
    },
  });
}

export function useClearCart() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => clearCartRequest(),
    onSuccess: (cart) => {
      queryClient.setQueryData(queryKeys.cart, cart);
    },
    onError: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.cart });
    },
  });
}
