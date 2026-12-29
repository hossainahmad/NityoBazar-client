"use client";

import {
  ClipboardList,
  LayoutDashboard,
  PackagePlus,
  Store,
  UserRound,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { ROUTES } from "@/lib/routes";
import { cn } from "@/lib/utils";

const TABS = [
  {
    label: "Overview",
    href: ROUTES.manager,
    icon: LayoutDashboard,
    match: (pathname: string) => pathname === ROUTES.manager,
  },
  {
    label: "My store",
    href: ROUTES.managerStore,
    icon: Store,
    match: (pathname: string) => pathname === ROUTES.managerStore,
  },
  {
    label: "Add product",
    href: ROUTES.managerProductNew,
    icon: PackagePlus,
    match: (pathname: string) => pathname.startsWith("/manager/products"),
  },
  {
    label: "Orders",
    href: ROUTES.managerOrders,
    icon: ClipboardList,
    match: (pathname: string) =>
      pathname === ROUTES.managerOrders || pathname.startsWith(`${ROUTES.managerOrders}/`),
  },
  {
    label: "Profile",
    href: ROUTES.managerProfile,
    icon: UserRound,
    match: (pathname: string) => pathname === ROUTES.managerProfile,
  },
] as const;

/** Store manager workspace section tabs with active-route highlighting. */
export function ManagerNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Manager workspace" className="border-b border-line">
      <ul className="flex flex-wrap gap-1">
        {TABS.map((tab) => {
          const active = tab.match(pathname);
          const Icon = tab.icon;
          return (
            <li key={tab.href}>
              <Link
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative inline-flex items-center gap-2 rounded-t-xl px-4 py-3 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-cream",
                  active
                    ? "text-forest after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:rounded-full after:bg-forest"
                    : "text-muted hover:bg-forest/5 hover:text-forest",
                )}
              >
                <Icon className="size-4" aria-hidden="true" />
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
