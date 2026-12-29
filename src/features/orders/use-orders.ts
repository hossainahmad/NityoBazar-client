"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  cancelOrderRequest,
  fetchOrderDetail,
  fetchOrders,
  fetchOrdersOverview,
} from "@/features/orders/order-api";
import { ApiError } from "@/lib/api";
import { queryKeys } from "@/lib/query-keys";
import { useAuth } from "@/providers/auth-provider";

/** Private order queries only run for an authenticated customer session. */
function useCanFetchOrders(): boolean {
  const { user, status } = useAuth();
  return status === "authenticated" && user?.role === "customer";
}

export function useOrdersOverview() {
  const enabled = useCanFetchOrders();
  return useQuery({
    queryKey: queryKeys.ordersOverview,
    queryFn: ({ signal }) => fetchOrdersOverview(signal),
    enabled,
  });
}

export function useOrdersList(page: number, limit = 10) {
  const enabled = useCanFetchOrders();
  return useQuery({
    queryKey: queryKeys.ordersList(page, limit),
    queryFn: ({ signal }) => fetchOrders(page, limit, signal),
    enabled,
    placeholderData: keepPreviousData,
  });
}

export function useOrderDetail(orderId: string) {
  const enabled = useCanFetchOrders() && Boolean(orderId);
  return useQuery({
    queryKey: queryKeys.orderDetail(orderId),
    queryFn: ({ signal }) => fetchOrderDetail(orderId, signal),
    enabled,
    retry: (failureCount, error) => {
      if (error instanceof ApiError && (error.status === 404 || error.status === 401)) return false;
      return failureCount < 1;
    },
  });
}

export function useCancelOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ orderId, reason }: { orderId: string; reason?: string }) =>
      cancelOrderRequest(orderId, reason),
    onSuccess: (result, variables) => {
      const updatedOrder = result.orders.find((order) => order.id === variables.orderId);
      if (updatedOrder) {
        queryClient.setQueryData(queryKeys.orderDetail(variables.orderId), {
          order: updatedOrder,
          payment: result.payment,
        });
      }
      void queryClient.invalidateQueries({ queryKey: queryKeys.orders });
      void queryClient.invalidateQueries({ queryKey: queryKeys.cart });
    },
  });
}
