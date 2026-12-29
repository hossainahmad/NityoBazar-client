import { ApiError, browserGet, browserSend } from "@/lib/api";
import type { SavedAddressInput, UserProfile } from "@/types/profile";

function unwrapProfile(data: { user?: UserProfile } | null | undefined): UserProfile {
  if (!data?.user) {
    throw new ApiError(502, "INVALID_API_RESPONSE", "The profile service returned an unexpected response.");
  }
  return data.user;
}

export async function fetchProfile(signal?: AbortSignal): Promise<UserProfile> {
  const data = await browserGet<{ user?: UserProfile }>("/api/users/me", { signal });
  return unwrapProfile(data);
}

export type UpdateProfileInput = {
  name?: string;
  photoUrl?: string | null;
  phone?: string | null;
};

export async function updateProfileRequest(input: UpdateProfileInput): Promise<UserProfile> {
  const data = await browserSend<{ user?: UserProfile }>("/api/users/me", {
    method: "PATCH",
    body: input,
  });
  return unwrapProfile(data);
}

export async function changePasswordRequest(input: {
  currentPassword: string;
  newPassword: string;
}): Promise<void> {
  await browserSend<{ passwordChanged: boolean }>("/api/users/me/password", {
    method: "PATCH",
    body: input,
  });
}

export async function updateAddressesRequest(
  addresses: SavedAddressInput[],
): Promise<UserProfile> {
  const data = await browserSend<{ user?: UserProfile }>("/api/users/me/addresses", {
    method: "PATCH",
    body: { addresses },
  });
  return unwrapProfile(data);
}
