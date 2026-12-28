import { ArrowRight, Store } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { EmptyState } from "@/components/shared/empty-state";
import { Reveal } from "@/components/shared/reveal";
import { SectionHeading } from "@/components/shared/section-heading";
import { Button } from "@/components/ui/button";
import { SectionError } from "@/features/catalogue/components/data-error";
import { StoreCard } from "@/features/catalogue/components/store-card";
import { StoreGridSkeleton } from "@/features/catalogue/components/skeletons";
import { fetchStores, type StoreSummary } from "@/lib/catalogue";

async function PopularStores() {
  let stores: StoreSummary[] | null = null;
  try {
    stores = await fetchStores({ sort: "popular", limit: 5 });
  } catch {
    stores = null;
  }

  if (stores === null) {
    return (
      <SectionError
        title="We couldn't load popular stores."
        description="The store directory is temporarily unavailable. Please try again in a moment."
      />
    );
  }

  if (stores.length === 0) {
    return (
      <EmptyState
        icon={Store}
        title="Stores are moving in soon."
        description="We're onboarding neighbourhood grocers across Dhaka. Check back shortly to meet them."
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
      <ul role="list" className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {stores.map((store, index) => (
          <li
            key={store.id}
            className={index === 0 ? "h-full sm:col-span-2 lg:col-span-1" : "h-full"}
          >
            <StoreCard store={store} />
          </li>
        ))}
      </ul>
    </Reveal>
  );
}

/** Popular neighbourhood stores ranked by live product count. */
export function PopularStoresSection() {
  return (
    <section
      aria-labelledby="stores-heading"
      className="border-y border-line bg-paper py-16 sm:py-20 lg:py-24"
    >
      <div className="container-page">
        <Reveal>
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <SectionHeading
              eyebrow="Popular stores"
              id="stores-heading"
              title="Neighbourhood grocers, online."
              description="Meet the local stores behind your basket — see what each one stocks, how much is in stock and where to find them."
            />
            <Button asChild variant="secondary" className="group w-fit shrink-0">
              <Link href="/shop">
                Shop from every store
                <ArrowRight
                  className="transition-transform duration-200 group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
            </Button>
          </div>
        </Reveal>

        <div className="mt-10">
          <Suspense fallback={<StoreGridSkeleton count={5} />}>
            <PopularStores />
          </Suspense>
        </div>
      </div>
    </section>
  );
}
