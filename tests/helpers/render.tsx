import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, type RenderOptions, type RenderResult } from "@testing-library/react";
import type { ReactElement, ReactNode } from "react";

import { AuthProvider } from "@/providers/auth-provider";
import type { SessionUser } from "@/types/auth";

/** Fresh QueryClient per test with retries disabled so failures surface immediately. */
export function createTestQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0, staleTime: 0 },
      mutations: { retry: false },
    },
  });
}

export type ProvidersOptions = {
  /** Seeded session user; pass `null` for a guest (skips `/api/auth/me`). */
  user?: SessionUser | null;
  /** When true, do not seed AuthProvider so it fetches `/api/auth/me`. */
  unseeded?: boolean;
  queryClient?: QueryClient;
};

export function Providers({
  children,
  user = null,
  unseeded = false,
  queryClient,
}: ProvidersOptions & { children: ReactNode }) {
  const client = queryClient ?? createTestQueryClient();
  return (
    <QueryClientProvider client={client}>
      <AuthProvider initialUser={unseeded ? undefined : user}>{children}</AuthProvider>
    </QueryClientProvider>
  );
}

/** Renders UI wrapped with a QueryClientProvider and seeded AuthProvider. */
export function renderWithProviders(
  ui: ReactElement,
  options: ProvidersOptions & Omit<RenderOptions, "wrapper"> = {},
): RenderResult & { queryClient: QueryClient } {
  const {
    user = null,
    unseeded = false,
    queryClient = createTestQueryClient(),
    ...renderOptions
  } = options;
  const result = render(ui, {
    wrapper: ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>
        <AuthProvider initialUser={unseeded ? undefined : user}>{children}</AuthProvider>
      </QueryClientProvider>
    ),
    ...renderOptions,
  });
  return { ...result, queryClient };
}
