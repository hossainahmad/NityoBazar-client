import type { SessionUser } from "@/types/auth";

/** Saved delivery address returned by `/api/users/me`. */
export type ProfileAddress = {
  id: string;
  label: string;
  recipient: string;
  phone: string;
  address: string;
  area: string | null;
  city: string;
  postcode: string | null;
  isDefault: boolean;
};

/** Editable delivery address payload accepted by `PATCH /api/users/me/addresses`. */
export type SavedAddressInput = {
  label: string;
  recipient: string;
  phone: string;
  address: string;
  area?: string;
  city: string;
  postcode?: string;
  isDefault: boolean;
};

/** Extended profile shape for profile management (adds saved addresses). */
export type UserProfile = SessionUser & {
  addresses: ProfileAddress[];
  updatedAt: string;
};

export const MAX_SAVED_ADDRESSES = 5;

export function toSessionUser(profile: SessionUser): SessionUser {
  return {
    id: profile.id,
    name: profile.name,
    email: profile.email,
    role: profile.role,
    status: profile.status,
    provider: profile.provider,
    photoUrl: profile.photoUrl,
    phone: profile.phone,
    createdAt: profile.createdAt,
  };
}
