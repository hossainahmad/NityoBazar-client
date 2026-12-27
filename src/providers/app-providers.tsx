"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MotionConfig } from "motion/react";
import { useState, type ReactNode } from "react";
import { Toaster } from "sonner";

import { AuthProvider } from "./auth-provider";

/**
 * Global client providers: TanStack Query (server state), Motion (reduced-motion
 * aware), Auth session shell and Sonner toasts styled with brand tokens.
 */
export function AppProviders({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60_000,
            refetchOnWindowFocus: false,
            retry: 1,
          },
          mutations: {
            retry: 0,
          },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <MotionConfig reducedMotion="user">
        <AuthProvider>
          {children}
          <Toaster
            position="top-right"
            closeButton
            toastOptions={{
              classNames: {
                toast:
                  "!rounded-2xl !border !border-line !bg-paper !font-sans !text-ink !shadow-lift",
                title: "!text-sm !font-bold !text-forest",
                description: "!text-[0.8125rem] !text-muted",
                actionButton: "!rounded-lg !bg-forest !text-cream",
                closeButton:
                  "!border-line !bg-paper !text-forest hover:!bg-leaf-soft",
              },
            }}
          />
        </AuthProvider>
      </MotionConfig>
    </QueryClientProvider>
  );
}
