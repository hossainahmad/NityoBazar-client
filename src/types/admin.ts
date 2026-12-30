import type { AuthProviderName, UserRole, UserStatus } from "@/types/auth";

export const ADMIN_MANAGER_STATUS_FILTERS = ["all", "pending", "active", "inactive"] as const;
export type AdminManagerStatusFilter = (typeof ADMIN_MANAGER_STATUS_FILTERS)[number];

export type AdminManagerListParams = {
  page?: number;
  limit?: number;
  q?: string;
  status?: AdminManagerStatusFilter;
};

export type AdminPaginationMeta = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

/** Manager account shape returned by `GET /api/admin/managers`. */
export type AdminManager = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  provider: AuthProviderName;
  photoUrl: string | null;
  phone: string | null;
  createdAt: string;
};
