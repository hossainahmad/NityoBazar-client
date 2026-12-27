import type { Metadata } from "next";
import { Home, Store } from "lucide-react";
import Link from "next/link";

import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Page not found",
  description: "The page you were looking for could not be found on NityoBazar.",
};

/**
 * Custom 404 page (rendered for unmatched routes and notFound() calls).
 * Root-level not-found does not inherit the (public) route-group layout, so it
 * renders the shared header and footer itself.
 */
export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      <SiteHeader />
      <main id="main-content" tabIndex={-1} className="flex flex-1 items-center py-20 focus:outline-none sm:py-28">
        <div className="container-page">
          <div className="mx-auto flex max-w-2xl flex-col items-center text-center">
            <p className="text-overline uppercase text-gold-deep">Error 404</p>
            <p
              aria-hidden="true"
              className="mt-4 text-[7rem] font-extrabold leading-none tracking-[-0.06em] text-forest sm:text-[9rem]"
            >
              4<span className="text-leaf">0</span>4
            </p>
            <h1 className="mt-3 text-title text-forest">This aisle doesn&apos;t exist.</h1>
            <p className="mt-4 max-w-lg text-base leading-relaxed text-muted sm:text-lg">
              The page you were looking for may have been moved, removed or never stocked.
              Let&apos;s get you back to something fresh.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg">
                <Link href="/">
                  <Home aria-hidden="true" />
                  Back to home
                </Link>
              </Button>
              <Button asChild size="lg" variant="secondary">
                <Link href="/shop">
                  <Store aria-hidden="true" />
                  Visit the shop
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
