"use client";

import { Leaf, Menu } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

import { Logo } from "@/components/brand/logo";
import { CartButton } from "@/components/layout/cart-button";
import { MobileNav } from "@/components/layout/mobile-nav";
import { ProfileMenu } from "@/components/layout/profile-menu";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatBDT } from "@/lib/format";
import { isNavItemActive, mainNav, type NavItem } from "@/lib/navigation";
import { getDashboardPath } from "@/lib/routes";
import { siteConfig } from "@/lib/site-config";
import { cn } from "@/lib/utils";
import { useAuth } from "@/providers/auth-provider";

/**
 * Sticky public site header: announcement strip, brand logo, primary nav,
 * dynamic cart badge, guest auth actions or signed-in profile menu, and the
 * mobile navigation drawer.
 */
export function SiteHeader() {
  const pathname = usePathname();
  const { user, status } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const items: NavItem[] = user
    ? [...mainNav, { label: "Dashboard", href: getDashboardPath(user.role) }]
    : [...mainNav];

  return (
    <>
      <div className="border-b border-forest-deep bg-forest-deep text-cream">
        <div className="container-page flex min-h-9 items-center justify-center gap-2 py-2 text-center">
          <Leaf className="size-3.5 shrink-0 text-gold" aria-hidden="true" />
          <p className="text-xs font-medium tracking-[0.01em]">
            <span className="sm:hidden">
              Free delivery on store orders over {formatBDT(siteConfig.delivery.freeThreshold)}
            </span>
            <span className="hidden sm:inline">
              Fresh groceries from trusted local stores — free delivery on store orders over{" "}
              {formatBDT(siteConfig.delivery.freeThreshold)}
            </span>
          </p>
        </div>
      </div>

      <header className="sticky top-0 z-40 border-b border-forest/15 bg-cream/95 backdrop-blur-sm">
        <div className="container-page flex h-[4.5rem] items-center justify-between gap-4">
          <div className="flex items-center gap-8 lg:gap-10">
            <Link
              href="/"
              aria-label="NityoBazar home"
              className="shrink-0 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-4 focus-visible:ring-offset-cream"
            >
              <Logo variant="full" className="h-10 w-auto sm:h-11" preload />
            </Link>

            <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
              {items.map((item) => {
                const active = isNavItemActive(pathname, item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "relative rounded-sm px-3.5 py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold",
                      active ? "text-forest" : "text-muted hover:text-forest",
                    )}
                  >
                    {item.label}
                    {active ? (
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-3.5 -bottom-[1.15rem] h-0.5 bg-gold"
                      />
                    ) : null}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5">
            <CartButton />

            {status === "loading" ? (
              <div className="hidden items-center gap-2 md:flex" aria-hidden="true">
                <Skeleton className="h-10 w-20 rounded-md" />
                <Skeleton className="h-10 w-32 rounded-md" />
              </div>
            ) : user ? (
              <div className="hidden md:block">
                <ProfileMenu user={user} />
              </div>
            ) : (
              <div className="hidden items-center gap-2 md:flex">
                <Button asChild variant="ghost" size="sm" className="h-10 px-3.5">
                  <Link href="/login">Log in</Link>
                </Button>
                <Button asChild size="sm" className="h-10 px-4">
                  <Link href="/register">Create account</Link>
                </Button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              aria-haspopup="dialog"
              aria-expanded={mobileOpen}
              className="inline-flex size-11 items-center justify-center rounded-md text-forest transition-colors hover:bg-forest/6 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold md:hidden"
            >
              <Menu className="size-5.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <MobileNav open={mobileOpen} onOpenChange={setMobileOpen} pathname={pathname} />
    </>
  );
}
