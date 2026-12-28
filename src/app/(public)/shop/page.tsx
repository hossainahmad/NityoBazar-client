import type { Metadata } from "next";
import { Suspense } from "react";

import { ShopBrowser } from "@/features/shop/shop-browser";
import { ShopSkeleton } from "@/features/shop/shop-skeleton";

export const metadata: Metadata = {
  title: "Shop",
  description:
    "Browse fresh groceries and everyday essentials from trusted local stores on NityoBazar. Search, filter by category, store, price and offers.",
  alternates: { canonical: "/shop" },
};

/** Public catalogue: searchable, filterable and paginated groceries. */
export default function ShopPage({ searchParams }: PageProps<"/shop">) {
  return (
    <div className="pb-20 pt-10 sm:pb-24 sm:pt-14">
      <div className="container-page">
        <div className="max-w-2xl">
          <p className="text-overline uppercase text-gold-deep">Shop</p>
          <h1 className="mt-3 text-title text-forest">Shop groceries</h1>
          <p className="mt-4 text-base leading-relaxed text-muted sm:text-lg">
            Search fresh produce, pantry staples and everyday essentials from trusted
            neighbourhood stores across Dhaka — compare prices and see what is in stock right
            now.
          </p>
        </div>

        <div className="mt-10">
          <Suspense fallback={<ShopSkeleton />}>
            <ShopBrowser searchParams={searchParams} />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
