import { ArrowRight, BadgePercent } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { EmptyState } from "@/components/shared/empty-state";
import { Reveal } from "@/components/shared/reveal";
import { SectionHeading } from "@/components/shared/section-heading";
import { Button } from "@/components/ui/button";
import { SectionError } from "@/features/catalogue/components/data-error";
import { ProductGrid } from "@/features/catalogue/components/product-grid";
import { ProductGridSkeleton } from "@/features/catalogue/components/skeletons";
import { fetchProducts, type ProductSummary } from "@/lib/catalogue";

async function SpecialOffers() {
  let products: ProductSummary[] | null = null;
  try {
    ({ products } = await fetchProducts({
      discounted: true,
      inStock: true,
      sort: "discount",
      limit: 4,
    }));
  } catch {
    products = null;
  }

  if (products === null) {
    return (
      <SectionError
        tone="dark"
        title="We couldn't load special offers."
        description="The latest discounts are temporarily unavailable. Please try again shortly."
      />
    );
  }

  if (products.length === 0) {
    return (
      <EmptyState
        icon={BadgePercent}
        tone="dark"
        title="No offers are running right now."
        description="New deals land regularly. Browse the full shop to see today's prices."
        actions={
          <Button asChild variant="accent">
            <Link href="/shop">Browse the shop</Link>
          </Button>
        }
      />
    );
  }

  return (
    <Reveal delay={0.05}>
      <ProductGrid products={products} />
    </Reveal>
  );
}

/** Dark promotional band featuring the deepest in-stock discounts. */
export function SpecialOffersSection() {
  return (
    <section
      aria-labelledby="special-offers-heading"
      className="relative overflow-hidden bg-forest-deep py-16 text-cream sm:py-20 lg:py-24"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute -right-24 -top-28 size-80 rounded-full border border-cream/10" />
        <div className="absolute -right-8 -top-12 size-48 rounded-full border border-cream/10" />
        <div className="surface-dots-light absolute bottom-8 left-6 hidden h-32 w-40 opacity-50 lg:block" />
        <div className="absolute left-1/2 top-8 size-3 rounded-full bg-gold" />
      </div>

      <div className="container-page relative">
        <Reveal>
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <SectionHeading
              eyebrow="Special offers"
              id="special-offers-heading"
              tone="dark"
              title="This week's freshest deals."
              description="Groceries with active discounts, sorted by the biggest savings — every price already worked out for you."
            />
            <Button asChild variant="accent" className="group w-fit shrink-0">
              <Link href="/shop?discounted=1">
                See all offers
                <ArrowRight
                  className="transition-transform duration-200 group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
            </Button>
          </div>
        </Reveal>

        <div className="mt-10">
          <Suspense
            fallback={<ProductGridSkeleton count={4} tone="dark" label="Loading special offers" />}
          >
            <SpecialOffers />
          </Suspense>
        </div>
      </div>
    </section>
  );
}
