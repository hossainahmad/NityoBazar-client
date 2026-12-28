import { ArrowRight, PackageOpen } from "lucide-react";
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

async function FeaturedProducts() {
  let products: ProductSummary[] | null = null;
  try {
    ({ products } = await fetchProducts({ sort: "featured", inStock: true, limit: 8 }));
  } catch {
    products = null;
  }

  if (products === null) {
    return (
      <SectionError
        title="We couldn't load featured products."
        description="The catalogue is temporarily unavailable. Please try again in a moment."
      />
    );
  }

  if (products.length === 0) {
    return (
      <EmptyState
        icon={PackageOpen}
        title="Fresh picks are on their way."
        description="Our stores are stocking their shelves right now. Browse the full shop in the meantime."
        actions={
          <Button asChild variant="secondary">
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

/** Homepage featured products, streamed independently from the static shell. */
export function FeaturedProductsSection() {
  return (
    <section aria-labelledby="featured-heading" className="py-16 sm:py-20 lg:py-24">
      <div className="container-page">
        <Reveal>
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <SectionHeading
              eyebrow="Featured products"
              id="featured-heading"
              title="Popular picks from local stores."
              description="Fresh produce, pantry staples and everyday essentials — in stock right now at neighbourhood grocers across Dhaka."
            />
            <Button asChild variant="secondary" className="group w-fit shrink-0">
              <Link href="/shop">
                View all products
                <ArrowRight
                  className="transition-transform duration-200 group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
            </Button>
          </div>
        </Reveal>

        <div className="mt-10">
          <Suspense fallback={<ProductGridSkeleton count={8} label="Loading featured products" />}>
            <FeaturedProducts />
          </Suspense>
        </div>
      </div>
    </section>
  );
}
