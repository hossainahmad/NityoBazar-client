"use client";

import {
  LayoutDashboard,
  ReceiptText,
  Store,
  Tags,
  UserRound,
  UsersRound,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { ROUTES } from "@/lib/routes";
import { cn } from "@/lib/utils";

const TABS = [
  {
    label: "Overview",
    href: ROUTES.admin,
    icon: LayoutDashboard,
    match: (pathname: string) => pathname === ROUTES.admin,
  },
  {
    label: "Managers",
    href: ROUTES.adminManagers,
    icon: UsersRound,
    match: (pathname: string) => pathname === ROUTES.adminManagers,
  },
  {
    label: "Stores",
    href: ROUTES.adminStores,
    icon: Store,
    match: (pathname: string) => pathname === ROUTES.adminStores,
  },
  {
    label: "Categories",
    href: ROUTES.adminCategories,
    icon: Tags,
    match: (pathname: string) => pathname === ROUTES.adminCategories,
  },
  {
    label: "Transactions",
    href: ROUTES.adminTransactions,
    icon: ReceiptText,
    match: (pathname: string) => pathname === ROUTES.adminTransactions,
  },
  {
    label: "Profile",
    href: ROUTES.adminProfile,
    icon: UserRound,
    match: (pathname: string) => pathname === ROUTES.adminProfile,
  },
] as const;

/** Administrator workspace section tabs with active-route highlighting. */
export function AdminNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Admin workspace" className="border-b border-line">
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
                  "relative inline-flex items-center gap-2 rounded-t-xl px-3.5 py-3 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-cream sm:px-4",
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
