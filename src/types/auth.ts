export type UserRole = "customer" | "manager" | "admin";

export type UserStatus = "active" | "pending" | "inactive";

/** Session shape returned by `GET /api/auth/me` (Phase 3/5). */
export type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  photoUrl?: string | null;
};
