export type UserRole = "customer" | "manager" | "admin";

export type UserStatus = "active" | "pending" | "inactive";

export type AuthProviderName = "local" | "google";

/** Public session shape returned by `GET /api/auth/me` and the auth endpoints. */
export type SessionUser = {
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
