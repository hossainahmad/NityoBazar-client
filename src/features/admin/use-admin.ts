"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  fetchAdminManagers,
  updateAdminManagerStatusRequest,
} from "@/features/admin/admin-api";
import { queryKeys } from "@/lib/query-keys";
import { useAuth } from "@/providers/auth-provider";
import type { AdminManagerListParams } from "@/types/admin";

/** Admin queries only run for an authenticated administrator session. */
function useCanFetchAdmin(): boolean {
  const { user, status } = useAuth();
  return status === "authenticated" && user?.role === "admin";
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
    },
  });
}
