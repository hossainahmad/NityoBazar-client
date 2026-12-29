"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  changePasswordRequest,
  fetchProfile,
  updateAddressesRequest,
  updateProfileRequest,
  type UpdateProfileInput,
} from "@/features/profile/profile-api";
import { queryKeys } from "@/lib/query-keys";
import { useAuth } from "@/providers/auth-provider";
import { toSessionUser, type SavedAddressInput, type UserProfile } from "@/types/profile";

export function useProfileQuery(options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: queryKeys.profile,
    queryFn: ({ signal }) => fetchProfile(signal),
    enabled: options.enabled ?? true,
    staleTime: 30_000,
  });
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();
  const { setUser } = useAuth();

  return useMutation({
    mutationFn: (input: UpdateProfileInput) => updateProfileRequest(input),
    onSuccess: (profile) => {
      queryClient.setQueryData<UserProfile>(queryKeys.profile, profile);
      setUser(toSessionUser(profile));
    },
  });
}

export function useUpdateAddresses() {
  const queryClient = useQueryClient();
  const { setUser } = useAuth();

  return useMutation({
    mutationFn: (addresses: SavedAddressInput[]) => updateAddressesRequest(addresses),
    onSuccess: (profile) => {
      queryClient.setQueryData<UserProfile>(queryKeys.profile, profile);
      setUser(toSessionUser(profile));
    },
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: (input: { currentPassword: string; newPassword: string }) =>
      changePasswordRequest(input),
  });
}
