"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  createAdminCategoryRequest,
  createAdminStoreRequest,
  deleteAdminCategoryRequest,
  deleteAdminStoreRequest,
  fetchAdminAnalytics,
  fetchAdminCategories,
  fetchAdminManagers,
  fetchAdminOverview,
  fetchAdminStores,
  fetchAdminTransactions,
  updateAdminManagerStatusRequest,
  updateAdminCategoryRequest,
  updateAdminStoreRequest,
} from "@/features/admin/admin-api";
import { queryKeys } from "@/lib/query-keys";
import { useAuth } from "@/providers/auth-provider";
import type {
  AdminCategoryInput,
  AdminManagerListParams,
  AdminStoreInput,
  AdminStoreListParams,
  AdminTransactionListParams,
} from "@/types/admin";

/** Admin queries only run for an authenticated administrator session. */
function useCanFetchAdmin(): boolean {
  const { user, status } = useAuth();
  return status === "authenticated" && user?.role === "admin";
}

export function useAdminOverview() {
  const enabled = useCanFetchAdmin();
  return useQuery({
    queryKey: queryKeys.adminOverview,
    queryFn: ({ signal }) => fetchAdminOverview(signal),
    enabled,
  });
}

export function useAdminAnalytics(days: number) {
  const enabled = useCanFetchAdmin();
  return useQuery({
    queryKey: queryKeys.adminAnalytics(days),
    queryFn: ({ signal }) => fetchAdminAnalytics(days, signal),
    enabled,
  });
}

export function useAdminManagers(params: AdminManagerListParams) {
  const enabled = useCanFetchAdmin();
  return useQuery({
    queryKey: queryKeys.adminManagerList(params),
    queryFn: ({ signal }) => fetchAdminManagers(params, signal),
    enabled,
    placeholderData: keepPreviousData,
  });
}

export function useUpdateAdminManagerStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      managerId,
      status,
    }: {
      managerId: string;
      status: "active" | "inactive";
    }) => updateAdminManagerStatusRequest(managerId, status),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.adminManagersRoot });
      // Active manager choices for store assignment change with account status.
      void queryClient.invalidateQueries({ queryKey: queryKeys.adminStoresRoot });
      void queryClient.invalidateQueries({ queryKey: queryKeys.adminOverview });
    },
  });
}

export function useAdminStores(params: AdminStoreListParams) {
  const enabled = useCanFetchAdmin();
  return useQuery({
    queryKey: queryKeys.adminStoreList(params),
    queryFn: ({ signal }) => fetchAdminStores(params, signal),
    enabled,
    placeholderData: keepPreviousData,
  });
}

export function useCreateAdminStore() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: AdminStoreInput) => createAdminStoreRequest(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.adminStoresRoot });
      void queryClient.invalidateQueries({ queryKey: queryKeys.adminOverview });
      void queryClient.invalidateQueries({ queryKey: queryKeys.adminManagersRoot });
    },
  });
}

export function useUpdateAdminStore() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ storeId, input }: { storeId: string; input: Partial<AdminStoreInput> }) =>
      updateAdminStoreRequest(storeId, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.adminStoresRoot });
      void queryClient.invalidateQueries({ queryKey: queryKeys.adminOverview });
      void queryClient.invalidateQueries({ queryKey: queryKeys.adminManagersRoot });
    },
  });
}

export function useDeleteAdminStore() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (storeId: string) => deleteAdminStoreRequest(storeId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.adminStoresRoot });
      void queryClient.invalidateQueries({ queryKey: queryKeys.adminOverview });
    },
  });
}

export function useAdminCategories() {
  const enabled = useCanFetchAdmin();
  return useQuery({
    queryKey: queryKeys.adminCategories,
    queryFn: ({ signal }) => fetchAdminCategories(signal),
    enabled,
  });
}

export function useCreateAdminCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: AdminCategoryInput) => createAdminCategoryRequest(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.adminCategories });
      void queryClient.invalidateQueries({ queryKey: queryKeys.adminOverview });
      void queryClient.invalidateQueries({ queryKey: queryKeys.categories });
    },
  });
}

export function useUpdateAdminCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      categoryId,
      input,
    }: {
      categoryId: string;
      input: Partial<AdminCategoryInput>;
    }) => updateAdminCategoryRequest(categoryId, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.adminCategories });
      void queryClient.invalidateQueries({ queryKey: queryKeys.adminOverview });
      void queryClient.invalidateQueries({ queryKey: queryKeys.categories });
    },
  });
}

export function useDeleteAdminCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (categoryId: string) => deleteAdminCategoryRequest(categoryId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.adminCategories });
      void queryClient.invalidateQueries({ queryKey: queryKeys.adminOverview });
      void queryClient.invalidateQueries({ queryKey: queryKeys.categories });
    },
  });
}

export function useAdminTransactions(params: AdminTransactionListParams) {
  const enabled = useCanFetchAdmin();
  return useQuery({
    queryKey: queryKeys.adminTransactionList(params),
    queryFn: ({ signal }) => fetchAdminTransactions(params, signal),
    enabled,
    placeholderData: keepPreviousData,
  });
}
