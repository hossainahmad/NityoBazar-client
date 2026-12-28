import { PackageSearch, SearchX } from "lucide-react";
import Link from "next/link";

import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { CataloguePagination } from "@/features/catalogue/components/catalogue-pagination";
import { DataError, SectionError } from "@/features/catalogue/components/data-error";
import { ProductGrid } from "@/features/catalogue/components/product-grid";
import { ShopFilters } from "@/features/shop/shop-filters";
import {
  fetchCategories,
  fetchProducts,
  fetchStores,
  type ProductQuery,
} from "@/lib/catalogue";
import {
  buildShopHref,
  hasActiveFilters,
  parseShopParams,
  SHOP_PAGE_SIZE,
  shopHrefWith,
  type SearchParamsRecord,
  type ShopParams,
} from "@/lib/shop-params";

function toProductQuery(params: ShopParams): ProductQuery {
  const query: ProductQuery = {
    sort: params.sort,
    page: params.page,
    limit: SHOP_PAGE_SIZE,
  };

  if (params.q) query.q = params.q;
  if (params.category) query.category = params.category;
  if (params.store) query.store = params.store;
  if (params.minPrice !== undefined) query.minPrice = params.minPrice * 100;
  if (params.maxPrice !== undefined) query.maxPrice = params.maxPrice * 100;
  if (params.inStock) query.inStock = true;
  if (params.discounted) query.discounted = true;

  return query;
}

type ShopBrowserProps = {
  searchParams: Promise<SearchParamsRecord>;
};

/**
 * Server-rendered catalogue browser: parses URL filters, fetches categories,
 * stores and products in parallel and renders the filter rail beside results.
 * If every request fails it shows a full error panel; partial failures keep
 * whatever data loaded and explain what is missing.
 */
export async function ShopBrowser({ searchParams }: ShopBrowserProps) {
  const raw = await searchParams;
  const params = parseShopParams(raw);

  const [categoriesResult, storesResult, productsResult] = await Promise.allSettled([
    fetchCategories(),
    fetchStores({ sort: "name", limit: 48 }),
    fetchProducts(toProductQuery(params)),
  ]);

  const categoriesFailed = categoriesResult.status === "rejected";
  const storesFailed = storesResult.status === "rejected";
  const productsFailed = productsResult.status === "rejected";

  const categories = categoriesResult.status === "fulfilled" ? categoriesResult.value : [];
  const stores = storesResult.status === "fulfilled" ? storesResult.value : [];

  if (categoriesFailed && storesFailed && productsFailed) {
    return (
      <DataError
        title="We couldn't load the shop right now."
        description="The NityoBazar catalogue is temporarily unavailable. Check your connection and try again."
      />
    );
  }

  const filtersUnavailable = categoriesFailed || storesFailed;

  return (
    <div className="space-y-6">
      {filtersUnavailable ? (
        <SectionError
          title="Some filters couldn't be loaded."
          description="You can still browse products, search and sort — try refreshing to restore every filter option."
        />
      ) : null}

      <div className="grid gap-8 lg:grid-cols-[17rem_minmax(0,1fr)] lg:items-start lg:gap-10">
        <ShopFilters
          key={buildShopHref(params)}
          params={params}
          categories={categories}
          stores={stores}
        />

        <div className="min-w-0">
          {productsResult.status === "rejected" ? (
            <DataError
              title="We couldn't load the products."
              description="The product catalogue is temporarily unavailable. Please try again in a moment."
            />
          ) : (
            <ShopResults params={params} result={productsResult.value} />
          )}
        </div>
      </div>
    </div>
  );
}

function ShopResults({
  params,
  result,
}: {
  params: ShopParams;
  result: Awaited<ReturnType<typeof fetchProducts>>;
}) {
  const { products, meta } = result;
  const currentPage = meta.page;
  const total = meta.total;

  if (total === 0) {
    if (hasActiveFilters(params)) {
      return (
        <div className="rounded-3xl border border-line bg-paper px-6 py-14 shadow-soft sm:px-10">
          <EmptyState
            icon={SearchX}
            title="No groceries match those filters."
            description="Try a different search or clear a filter to see more of the catalogue."
            actions={
              <Button asChild>
                <Link href="/shop">Clear all filters</Link>
              </Button>
            }
          />
        </div>
      );
    }

    return (
      <div className="rounded-3xl border border-line bg-paper px-6 py-14 shadow-soft sm:px-10">
        <EmptyState
          icon={PackageSearch}
          title="The shelves are being stocked."
          description="No products are listed yet. Our stores are adding stock — check back shortly."
          actions={
            <Button asChild variant="secondary">
              <Link href="/">Back to home</Link>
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
          description="There are no products on this page. Head back to the first page to keep browsing."
          actions={
            <Button asChild>
              <Link href={shopHrefWith(params, { page: 1 })}>Back to page 1</Link>
            </Button>
          }
        />
      </div>
    );
  }

  const start = Math.max(1, (currentPage - 1) * meta.limit + 1);
  const end = start + products.length - 1;
  const queryEcho = params.q ? ` for “${params.q}”` : "";

  return (
    <div>
      <div className="flex flex-col gap-1.5 sm:flex-row sm:items-baseline sm:justify-between">
        <h2 className="sr-only">Products</h2>
        <p role="status" aria-live="polite" className="text-sm font-medium text-muted">
          Showing {start}–{end} of {total} {total === 1 ? "product" : "products"}
          {queryEcho}
        </p>
        {meta.totalPages > 1 ? (
          <p className="text-xs font-medium text-muted">
            Page {currentPage} of {meta.totalPages}
          </p>
        ) : null}
      </div>

      <ProductGrid products={products} className="mt-5 sm:gap-4 md:grid-cols-3 lg:grid-cols-4" />

      <CataloguePagination
        currentPage={currentPage}
        totalPages={meta.totalPages}
        hrefForPage={(page) => shopHrefWith(params, { page })}
        className="mt-10"
      />
    </div>
  );
}
