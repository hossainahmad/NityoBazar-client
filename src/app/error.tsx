"use client";

import { Home, RefreshCw, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";

import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { Button } from "@/components/ui/button";

/**
 * Route-level error boundary. Next.js 16.3+ passes `retry()` to re-fetch and
 * re-render the failed segment. `error` is `unknown` because client-thrown
 * values are not guaranteed to be Error instances.
 */
export default function ErrorPage({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error("Unexpected application error:", error);
  }, [error]);

  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      <SiteHeader />
      <main id="main-content" tabIndex={-1} className="flex flex-1 items-center py-20 focus:outline-none sm:py-28">
        <div className="container-page">
          <div className="mx-auto flex max-w-2xl flex-col items-center text-center">
            <span className="flex size-16 items-center justify-center rounded-2xl border border-gold/40 bg-gold-soft text-gold-deep">
              <TriangleAlert className="size-7" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <p className="mt-6 text-overline uppercase text-gold-deep">Something went wrong</p>
            <h1 className="mt-3 text-title text-forest">We dropped a basket.</h1>
            <p className="mt-4 max-w-lg text-base leading-relaxed text-muted sm:text-lg">
              An unexpected error interrupted this page. Your account and orders are safe — please
              try again, or head back home if it keeps happening.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button type="button" size="lg" onClick={() => retry()}>
                <RefreshCw aria-hidden="true" />
                Try again
              </Button>
              <Button asChild size="lg" variant="secondary">
                <Link href="/">
                  <Home aria-hidden="true" />
                  Back to home
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
