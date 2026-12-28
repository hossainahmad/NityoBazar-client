import type { Metadata } from "next";
import {
  ChevronRight,
  Clock,
  MapPin,
  PackageSearch,
  Phone,
  Store as StoreIcon,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { CataloguePagination } from "@/features/catalogue/components/catalogue-pagination";
import { DataError, SectionError } from "@/features/catalogue/components/data-error";
import { ProductGrid } from "@/features/catalogue/components/product-grid";
import {
  ProductGridSkeleton,
  StoreDetailSkeleton,
} from "@/features/catalogue/components/skeletons";
import { ApiError } from "@/lib/api";
import { fetchProducts, fetchStore, type StoreSummary } from "@/lib/catalogue";
import { getStorePath } from "@/lib/routes";
import {
  parsePageNumber,
  SHOP_PAGE_SIZE,
  type SearchParamsRecord,
} from "@/lib/shop-params";

type StorePageProps = PageProps<"/stores/[slug]">;

export async function generateMetadata({ params }: StorePageProps): Promise<Metadata> {
  const { slug } = await params;

  try {
    const store = await fetchStore(slug);
    return {
      title: store.name,
      description:
        store.description ??
        `Shop fresh groceries and everyday essentials from ${store.name} on NityoBazar.`,
      alternates: { canonical: getStorePath(store.slug) },
      openGraph: {
        type: "website",
        title: `${store.name} | NityoBazar`,
        description:
          store.description ??
          `Shop fresh groceries and everyday essentials from ${store.name} on NityoBazar.`,
        ...(store.coverUrl ? { images: [{ url: store.coverUrl, alt: store.name }] } : {}),
      },
    };
  } catch {
    return {
      title: "Store",
      description: "Browse a neighbourhood grocery store on NityoBazar.",
    };
  }
}

/** Public store profile with live stats and a paginated product listing. */
export default function StorePage({ params, searchParams }: StorePageProps) {
  return (
    <Suspense fallback={<StoreDetailSkeleton />}>
      <StoreContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

function StoreLoadError() {
  return (
    <div className="container-page py-16 sm:py-20">
      <DataError
        titleAs="h1"
        title="We couldn't load this store."
        description="The store profile is temporarily unavailable. Check your connection and try again in a moment."
        className="mx-auto max-w-2xl"
      />
    </div>
  );
}

async function StoreContent({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<SearchParamsRecord>;
}) {
  const { slug } = await params;

  let store: StoreSummary;
  try {
    store = await fetchStore(slug);
  } catch (error) {
    if (error instanceof ApiError && (error.status === 404 || error.status === 422)) {
      notFound();
    }
    return <StoreLoadError />;
  }

  const initial = store.name.trim().charAt(0).toUpperCase() || "N";
  const telHref = `tel:${store.phone.replace(/[\s-]+/g, "")}`;

  return (
    <div className="pb-20 pt-8 sm:pb-24 sm:pt-10">
      <div className="container-page">
        <nav aria-label="Breadcrumb" className="mb-6">
          <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
            <li>
              <Link
                href="/"
                className="rounded-sm font-medium transition-colors hover:text-forest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
              >
                Home
              </Link>
            </li>
            <li aria-hidden="true">
              <ChevronRight className="size-3.5 text-muted/60" />
            </li>
            <li>
              <Link
                href="/shop"
                className="rounded-sm font-medium transition-colors hover:text-forest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
              >
                Shop
              </Link>
            </li>
            <li aria-hidden="true">
              <ChevronRight className="size-3.5 text-muted/60" />
            </li>
            <li aria-current="page" className="line-clamp-1 max-w-[16rem] font-semibold text-forest sm:max-w-xs">
              {store.name}
            </li>
          </ol>
        </nav>

        <div className="relative">
          <div className="relative aspect-[16/9] overflow-hidden rounded-[2rem] bg-forest-deep shadow-soft sm:aspect-[16/6] lg:aspect-[16/5]">
            {store.coverUrl ? (
              <Image
                src={store.coverUrl}
                alt=""
                fill
                unoptimized
                sizes="(min-width: 1280px) 1216px, 100vw"
                className="object-cover"
              />
            ) : (
              <div
                aria-hidden="true"
                className="surface-dots-light absolute inset-0 flex items-center justify-center"
              >
                <StoreIcon className="size-20 text-cream/15" />
              </div>
            )}
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-forest-deep/75 via-forest-deep/15 to-transparent"
            />
          </div>

          <div className="relative z-10 mx-3 -mt-14 rounded-2xl border border-line bg-paper p-6 shadow-lift sm:mx-6 sm:-mt-20 sm:p-8 lg:mx-10">
            <div className="flex flex-col gap-8 lg:flex-row lg:items-start lg:justify-between">
              <div className="max-w-3xl">
                <div className="flex items-start gap-3.5">
                  <span
                    aria-hidden="true"
                    className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-forest text-lg font-extrabold text-cream shadow-soft"
                  >
                    {initial}
                  </span>
                  <div className="min-w-0">
                    <p className="text-overline uppercase text-gold-deep">Neighbourhood store</p>
                    <h1 className="mt-1.5 text-title text-forest">{store.name}</h1>
                  </div>
                </div>

                {store.description ? (
                  <p className="mt-4 text-base leading-relaxed text-muted">{store.description}</p>
                ) : null}

                <ul className="mt-5 flex flex-col gap-2.5 text-sm text-muted sm:flex-row sm:flex-wrap sm:items-start sm:gap-x-6">
                  <li className="flex items-start gap-2">
                    <MapPin className="mt-0.5 size-4 shrink-0 text-leaf-deep" aria-hidden="true" />
                    <span>{store.address}</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Phone className="mt-0.5 size-4 shrink-0 text-leaf-deep" aria-hidden="true" />
                    <a
                      href={telHref}
                      className="rounded-sm font-semibold text-forest underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
                    >
                      {store.phone}
                    </a>
                  </li>
                  {store.openingHours ? (
                    <li className="flex items-start gap-2">
                      <Clock className="mt-0.5 size-4 shrink-0 text-leaf-deep" aria-hidden="true" />
                      <span>{store.openingHours}</span>
                    </li>
                  ) : null}
                </ul>
              </div>

              <dl className="grid shrink-0 grid-cols-3 gap-3 rounded-2xl border border-line bg-cream/60 p-4 text-center">
                <div className="px-2">
                  <dd className="text-xl font-extrabold tracking-[-0.02em] text-forest">
                    {store.productCount}
                  </dd>
                  <dt className="mt-0.5 text-[0.6875rem] font-semibold uppercase tracking-[0.1em] text-muted">
                    Products
                  </dt>
                </div>
                <div className="border-x border-line px-2">
                  <dd className="text-xl font-extrabold tracking-[-0.02em] text-forest">
                    {store.inStockCount}
                  </dd>
                  <dt className="mt-0.5 text-[0.6875rem] font-semibold uppercase tracking-[0.1em] text-muted">
                    In stock
                  </dt>
                </div>
                <div className="px-2">
                  <dd className="text-xl font-extrabold tracking-[-0.02em] text-forest">
                    {store.categoryCount}
                  </dd>
                  <dt className="mt-0.5 text-[0.6875rem] font-semibold uppercase tracking-[0.1em] text-muted">
                    Categories
                  </dt>
                </div>
              </dl>
            </div>
          </div>
        </div>

        <section aria-labelledby="store-products-heading" className="mt-12 sm:mt-16">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-overline uppercase text-gold-deep">Shop this store</p>
              <h2 id="store-products-heading" className="mt-2 text-title text-forest">
                Products from {store.name}
              </h2>
            </div>
            <p className="text-sm font-medium text-muted">
              {store.productCount} {store.productCount === 1 ? "product" : "products"} ·{" "}
              {store.inStockCount} in stock
            </p>
          </div>

          <div className="mt-8">
            <Suspense
              fallback={
                <ProductGridSkeleton count={8} label={`Loading products from ${store.name}`} />
              }
            >
              <StoreProducts
                storeSlug={store.slug}
                storeName={store.name}
                searchParams={searchParams}
              />
            </Suspense>
          </div>
        </section>
      </div>
    </div>
  );
}

async function StoreProducts({
  storeSlug,
  storeName,
  searchParams,
}: {
  storeSlug: string;
  storeName: string;
  searchParams: Promise<SearchParamsRecord>;
}) {
  const raw = await searchParams;
  const rawPage = Array.isArray(raw.page) ? raw.page[0] : raw.page;
  const page = parsePageNumber(rawPage);
  const storePath = getStorePath(storeSlug);

  let result;
  try {
    result = await fetchProducts({
      store: storeSlug,
      page,
      limit: SHOP_PAGE_SIZE,
      sort: "featured",
    });
  } catch {
    return (
      <SectionError
        title={`We couldn't load products from ${storeName}.`}
        description="The store's shelves are temporarily unavailable. Please try again in a moment."
      />
    );
  }

  const { products, meta } = result;

  if (meta.total === 0) {
    return (
      <div className="rounded-3xl border border-line bg-paper px-6 py-14 shadow-soft sm:px-10">
        <EmptyState
          icon={PackageSearch}
          title="No products are on these shelves yet."
          description={`${storeName} hasn't listed any products yet. Check back soon or browse other stores in the shop.`}
          actions={
            <Button asChild variant="secondary">
              <Link href="/shop">Browse the shop</Link>
            </Button>
          }
        />
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <div className="rounded-3xl border border-line bg-paper px-6 py-14 shadow-soft sm:px-10">
        <EmptyState
          icon={PackageSearch}
          title="You've reached the end of the aisle."
          description="There are no products on this page. Head back to the first page to keep browsing this store."
          actions={
            <Button asChild>
              <Link href={storePath}>Back to page 1</Link>
            </Button>
          }
        />
      </div>
    );
  }

  const start = Math.max(1, (meta.page - 1) * meta.limit + 1);
  const end = start + products.length - 1;

  return (
    <div>
      <p role="status" aria-live="polite" className="text-sm font-medium text-muted">
        Showing {start}–{end} of {meta.total} {meta.total === 1 ? "product" : "products"}
      </p>
      <ProductGrid products={products} className="mt-5" />
      <CataloguePagination
        currentPage={meta.page}
        totalPages={meta.totalPages}
        hrefForPage={(target) => (target <= 1 ? storePath : `${storePath}?page=${target}`)}
        className="mt-10"
      />
    </div>
  );
}
