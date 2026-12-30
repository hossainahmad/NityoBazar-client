"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { ApiError, browserGet, browserSend } from "@/lib/api";
import { queryKeys } from "@/lib/query-keys";
import type { SessionUser } from "@/types/auth";

export type AuthStatus = "loading" | "authenticated" | "unauthenticated";

type AuthContextValue = {
  user: SessionUser | null;
  status: AuthStatus;
  isAuthenticated: boolean;
  /** Clears the server session (POST /api/auth/logout) and removes private query caches. */
  signOut: () => Promise<void>;
  /** Immediately updates the client session cache (after login, register or profile edit). */
  setUser: (user: SessionUser | null) => void;
  /** Re-reads the authoritative session from /api/auth/me. */
  refreshUser: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

async function fetchSession(): Promise<SessionUser | null> {
  try {
    const data = await browserGet<{ user: SessionUser }>("/api/auth/me");
    return data.user ?? null;
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
}

function clearPrivateCaches(queryClient: ReturnType<typeof useQueryClient>) {
  queryClient.removeQueries({ queryKey: queryKeys.cart });
  queryClient.removeQueries({ queryKey: queryKeys.profile });
  queryClient.removeQueries({ queryKey: queryKeys.orders });
  queryClient.removeQueries({ queryKey: queryKeys.checkout });
  queryClient.removeQueries({ queryKey: queryKeys.payments });
  queryClient.removeQueries({ queryKey: queryKeys.manager });
  queryClient.removeQueries({ queryKey: queryKeys.admin });
  queryClient.removeQueries({ queryKey: queryKeys.ai });
}

/**
 * Client-side session state backed by `GET /api/auth/me` through TanStack Query.
 *
 * `initialUser` is an optional controlled seed for SSR hydration and component
 * tests: when it is provided (including `null`), the provider skips the initial
 * request. The Express API remains the sole authority for every authorization
 * decision; this context only drives navigation and UI state.
 */
export function AuthProvider({
  children,
  initialUser,
}: {
  children: ReactNode;
  initialUser?: SessionUser | null;
}) {
  const queryClient = useQueryClient();
  const seeded = initialUser !== undefined;
  const [seedUser, setSeedUser] = useState<SessionUser | null>(initialUser ?? null);

  const sessionQuery = useQuery({
    queryKey: queryKeys.auth,
    queryFn: fetchSession,
    enabled: !seeded,
    staleTime: 60_000,
    retry: false,
  });

  const user = seeded ? seedUser : (sessionQuery.data ?? null);

  const setUser = useCallback(
    (nextUser: SessionUser | null) => {
      // Seeded providers keep the session in local state, so the cache may not
      // hold the current user yet; compare against the seeded identity instead.
      const previous = seeded
        ? seedUser
        : (queryClient.getQueryData<SessionUser | null>(queryKeys.auth) ?? null);
      const previousId = previous?.id ?? null;
      const nextId = nextUser?.id ?? null;

      if (seeded) setSeedUser(nextUser);
      queryClient.setQueryData(queryKeys.auth, nextUser);

      // Switching accounts (or signing in fresh) must never reuse another
      // account's cart, orders or profile data cached in memory.
      if (previousId !== nextId) {
        clearPrivateCaches(queryClient);
      }
    },
    [queryClient, seeded, seedUser],
  );

  const refreshUser = useCallback(async () => {
    if (seeded) return;
    await queryClient.invalidateQueries({ queryKey: queryKeys.auth });
  }, [queryClient, seeded]);

  const signOut = useCallback(async () => {
    try {
      await browserSend<{ loggedOut: boolean }>("/api/auth/logout", {
        method: "POST",
        body: {},
      });
    } catch {
      // The local session is cleared even when the API is unreachable; cookies
      // will be rejected on the next authenticated request anyway.
    } finally {
      if (seeded) setSeedUser(null);
      queryClient.setQueryData(queryKeys.auth, null);
      clearPrivateCaches(queryClient);
    }
  }, [queryClient, seeded]);

  const status: AuthStatus = seeded
    ? user
      ? "authenticated"
      : "unauthenticated"
    : sessionQuery.isPending
      ? "loading"
      : user
        ? "authenticated"
        : "unauthenticated";

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      status,
      isAuthenticated: user !== null,
      signOut,
      setUser,
      refreshUser,
    }),
    [user, status, signOut, setUser, refreshUser],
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
