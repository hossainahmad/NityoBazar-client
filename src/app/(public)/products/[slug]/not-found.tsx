import type { Metadata } from "next";
import { ArrowLeft, PackageX, Store } from "lucide-react";
import Link from "next/link";

import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Product not found",
  description: "This product is no longer available on NityoBazar.",
  robots: { index: false, follow: false },
};

/** 404 state for unknown or removed product slugs (rendered inside the public layout). */
export default function ProductNotFound() {
  return (
    <section className="relative overflow-hidden py-20 sm:py-28">
      <div
        aria-hidden="true"
        className="surface-dots pointer-events-none absolute -right-10 top-8 h-56 w-56 rounded-[2rem] opacity-50"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 bottom-0 size-64 rounded-full bg-leaf-soft"
      />
      <div className="container-page relative">
        <div className="mx-auto max-w-2xl rounded-[2rem] border border-line bg-paper/90 px-6 py-12 shadow-soft sm:px-12 sm:py-14">
          <EmptyState
            icon={PackageX}
            eyebrow="Product not found"
            title="This product is no longer on the shelf."
            description="It may have been removed by the store, or the link could be mistyped. Browse the shop to discover fresh groceries from local stores."
            titleAs="h1"
            actions={
              <>
                <Button asChild size="lg">
                  <Link href="/shop">
                    <Store aria-hidden="true" />
                    Browse the shop
                  </Link>
                </Button>
                <Button asChild size="lg" variant="secondary">
                  <Link href="/">
                    <ArrowLeft aria-hidden="true" />
                    Back to home
                  </Link>
                </Button>
              </>
            }
          />
        </div>
      </div>
    </section>
  );
}
