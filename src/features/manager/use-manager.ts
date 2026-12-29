"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  createManagerProductRequest,
  deleteManagerProductRequest,
  fetchManagerCategoryOptions,
  fetchManagerOrder,
  fetchManagerOrders,
  fetchManagerOverview,
  fetchManagerProduct,
  fetchManagerProducts,
  fetchManagerStore,
  updateManagerInventoryRequest,
  updateManagerOrderStatusRequest,
  updateManagerProductRequest,
  updateManagerStoreRequest,
} from "@/features/manager/manager-api";
import { queryKeys } from "@/lib/query-keys";
import { useAuth } from "@/providers/auth-provider";
import type {
  ManagerInventoryUpdateInput,
  ManagerOrder,
  ManagerOrderListParams,
  ManagerProduct,
  ManagerProductCreateInput,
  ManagerProductListParams,
  ManagerProductUpdateInput,
  ManagerStoreUpdateInput,
} from "@/types/manager";

/** Manager queries only run for an authenticated manager session. */
function useCanFetchManager(): boolean {
  const { user, status } = useAuth();
  return status === "authenticated" && user?.role === "manager";
}

function invalidateStoreData(queryClient: ReturnType<typeof useQueryClient>) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: queryKeys.managerOverview }),
    queryClient.invalidateQueries({ queryKey: queryKeys.managerStore }),
  ]);
}

function invalidateProductLists(queryClient: ReturnType<typeof useQueryClient>) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: queryKeys.managerProductsRoot }),
    invalidateStoreData(queryClient),
  ]);
}

function invalidateOrderData(queryClient: ReturnType<typeof useQueryClient>) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: queryKeys.managerOrdersRoot }),
    queryClient.invalidateQueries({ queryKey: queryKeys.managerOverview }),
  ]);
}

export function useManagerCategories() {
  const enabled = useCanFetchManager();
  return useQuery({
    queryKey: queryKeys.categories,
    queryFn: ({ signal }) => fetchManagerCategoryOptions(signal),
    enabled,
    staleTime: 60_000,
  });
}

export function useManagerOverview() {
  const enabled = useCanFetchManager();
  return useQuery({
    queryKey: queryKeys.managerOverview,
    queryFn: ({ signal }) => fetchManagerOverview(signal),
    enabled,
  });
}

export function useManagerStore() {
  const enabled = useCanFetchManager();
  return useQuery({
    queryKey: queryKeys.managerStore,
    queryFn: ({ signal }) => fetchManagerStore(signal),
    enabled,
  });
}

export function useUpdateManagerStore() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: ManagerStoreUpdateInput) => updateManagerStoreRequest(input),
    onSuccess: (store) => {
      queryClient.setQueryData(queryKeys.managerStore, store);
      void queryClient.invalidateQueries({ queryKey: queryKeys.managerOverview });
    },
  });
}

export function useManagerProducts(params: ManagerProductListParams) {
  const enabled = useCanFetchManager();
  return useQuery({
    queryKey: queryKeys.managerProductList(params),
    queryFn: ({ signal }) => fetchManagerProducts(params, signal),
    enabled,
    placeholderData: keepPreviousData,
  });
}

export function useManagerProduct(productId: string) {
  const enabled = useCanFetchManager() && productId !== "";
  return useQuery({
    queryKey: queryKeys.managerProductDetail(productId),
    queryFn: ({ signal }) => fetchManagerProduct(productId, signal),
    enabled,
  });
}

export function useCreateManagerProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: ManagerProductCreateInput) => createManagerProductRequest(input),
    onSuccess: (product) => {
      queryClient.setQueryData(queryKeys.managerProductDetail(product.id), product);
      void invalidateProductLists(queryClient);
    },
  });
}

export function useUpdateManagerProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ productId, input }: { productId: string; input: ManagerProductUpdateInput }) =>
      updateManagerProductRequest(productId, input),
    onSuccess: (product) => {
      queryClient.setQueryData(queryKeys.managerProductDetail(product.id), product);
      void invalidateProductLists(queryClient);
    },
  });
}

export function useUpdateManagerInventory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      productId,
      input,
    }: {
      productId: string;
      input: ManagerInventoryUpdateInput;
    }) => updateManagerInventoryRequest(productId, input),
    onSuccess: (product) => {
      queryClient.setQueryData<ManagerProduct>(
        queryKeys.managerProductDetail(product.id),
        product,
      );
      void invalidateProductLists(queryClient);
    },
  });
}

export function useDeleteManagerProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (productId: string) => deleteManagerProductRequest(productId),
    onSuccess: (_result, productId) => {
      queryClient.removeQueries({
        queryKey: queryKeys.managerProductDetail(productId),
        exact: true,
      });
      void invalidateProductLists(queryClient);
    },
  });
}

export function useManagerOrders(params: ManagerOrderListParams) {
  const enabled = useCanFetchManager();
  return useQuery({
    queryKey: queryKeys.managerOrderList(params),
    queryFn: ({ signal }) => fetchManagerOrders(params, signal),
    enabled,
    placeholderData: keepPreviousData,
  });
}

export function useManagerOrder(orderId: string) {
  const enabled = useCanFetchManager() && orderId !== "";
  return useQuery({
    queryKey: queryKeys.managerOrderDetail(orderId),
    queryFn: ({ signal }) => fetchManagerOrder(orderId, signal),
    enabled,
  });
}

export function useUpdateManagerOrderStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      orderId,
      status,
      note,
    }: {
      orderId: string;
      status: ManagerOrder["status"];
      note?: string;
    }) => updateManagerOrderStatusRequest(orderId, { status, note }),
    onSuccess: (order) => {
      queryClient.setQueryData(queryKeys.managerOrderDetail(order.id), order);
      void invalidateOrderData(queryClient);
    },
  });
}
