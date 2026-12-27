"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import type { SessionUser } from "@/types/auth";

type AuthContextValue = {
  user: SessionUser | null;
  status: "authenticated" | "unauthenticated";
  isAuthenticated: boolean;
  /** Clears the client session. Phase 5 wires this to POST /api/auth/logout + cache reset. */
  signOut: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * Client-side session shell.
 *
 * Phase 2 foundation: the provider starts unauthenticated (or with a provided
 * user for component tests / future SSR hydration). Phase 5 replaces the state
 * source with `GET /api/auth/me` and makes `signOut` call the API. No security
 * decision relies on this context — the Express API is always the authority.
 */
export function AuthProvider({
  children,
  initialUser = null,
}: {
  children: ReactNode;
  initialUser?: SessionUser | null;
}) {
  const [user, setUser] = useState<SessionUser | null>(initialUser);

  const signOut = useCallback(() => {
    setUser(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      status: user ? "authenticated" : "unauthenticated",
      isAuthenticated: user !== null,
      signOut,
    }),
    [user, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an <AuthProvider>.");
  }
  return context;
}
