"use client";

import { Search, TriangleAlert, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition, type ChangeEvent, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { formatBDT } from "@/lib/format";
import {
  buildShopHref,
  hasActiveFilters,
  MAX_PRICE_TAKA,
  MAX_SEARCH_LENGTH,
  parseTakaInput,
  PRODUCT_SORT_OPTIONS,
  shopHrefWith,
  type ProductSort,
  type ShopParams,
} from "@/lib/shop-params";
import { cn } from "@/lib/utils";

export type ShopFilterOption = {
  slug: string;
  name: string;
};

type ShopFiltersProps = {
  params: ShopParams;
  categories: ReadonlyArray<ShopFilterOption>;
  stores: ReadonlyArray<ShopFilterOption>;
};

type FilterChip = {
  key: string;
  label: string;
  removeHref: string;
};

const maxPriceMessage = formatBDT(MAX_PRICE_TAKA * 100);
const controlLabel = "text-sm font-semibold text-forest";

/**
 * Catalogue filter rail. Selects, checkboxes and the two forms all update the
 * URL query string (the source of truth) so results stay shareable and
 * server-rendered. Invalid price input is rejected inline without navigating.
 */
export function ShopFilters({ params, categories, stores }: ShopFiltersProps) {
  const router = useRouter();
  const [isPending, startNavTransition] = useTransition();

  // Immediate filter controls keep local state so rapid changes compose before
  // the server round-trip finishes. The parent re-mounts this component (via
  // key) whenever the canonical URL changes, resyncing every draft field.
  const [category, setCategory] = useState(params.category ?? "");
  const [store, setStore] = useState(params.store ?? "");
  const [sort, setSort] = useState<ProductSort>(params.sort);
  const [inStock, setInStock] = useState(params.inStock);
  const [discounted, setDiscounted] = useState(params.discounted);

  const [searchDraft, setSearchDraft] = useState(params.q ?? "");
  const [searchError, setSearchError] = useState<string | null>(null);
  const [minDraft, setMinDraft] = useState(params.minPrice !== undefined ? String(params.minPrice) : "");
  const [maxDraft, setMaxDraft] = useState(params.maxPrice !== undefined ? String(params.maxPrice) : "");
  const [priceError, setPriceError] = useState<string | null>(null);

  const pushParams = (overrides: Partial<ShopParams>) => {
    const next: ShopParams = {
      ...params,
      category: category || undefined,
      store: store || undefined,
      sort,
      inStock,
      discounted,
      page: 1,
      ...overrides,
    };
    startNavTransition(() => {
      router.push(buildShopHref(next), { scroll: false });
    });
  };

  const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const q = searchDraft.trim();
    if (q.length > MAX_SEARCH_LENGTH) {
      setSearchError(`Keep your search to ${MAX_SEARCH_LENGTH} characters or fewer.`);
      return;
    }
    setSearchError(null);
    pushParams({ q: q || undefined });
  };

  const handlePriceSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const rawMin = minDraft.trim();
    const rawMax = maxDraft.trim();

    let minPrice: number | undefined;
    let maxPrice: number | undefined;

    if (rawMin !== "") {
      minPrice = parseTakaInput(rawMin);
      if (minPrice === undefined) {
        setPriceError(`Enter a minimum price in whole taka between ৳0 and ${maxPriceMessage}.`);
        return;
      }
    }

    if (rawMax !== "") {
      maxPrice = parseTakaInput(rawMax);
      if (maxPrice === undefined) {
        setPriceError(`Enter a maximum price in whole taka between ৳0 and ${maxPriceMessage}.`);
        return;
      }
    }

    if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
      setPriceError("Minimum price can't be more than maximum price.");
      return;
    }

    setPriceError(null);
    pushParams({ minPrice, maxPrice });
  };

  const activeChips: FilterChip[] = [];
  if (params.q) {
    activeChips.push({
      key: "q",
      label: `Search: “${params.q}”`,
      removeHref: shopHrefWith(params, { q: undefined }),
    });
  }
  if (params.category) {
    const name = categories.find((item) => item.slug === params.category)?.name ?? params.category;
    activeChips.push({
      key: "category",
      label: `Category: ${name}`,
      removeHref: shopHrefWith(params, { category: undefined }),
    });
  }
  if (params.store) {
    const name = stores.find((item) => item.slug === params.store)?.name ?? params.store;
    activeChips.push({
      key: "store",
      label: `Store: ${name}`,
      removeHref: shopHrefWith(params, { store: undefined }),
    });
  }
  if (params.minPrice !== undefined) {
    activeChips.push({
      key: "minPrice",
      label: `Min: ${formatBDT(params.minPrice * 100)}`,
      removeHref: shopHrefWith(params, { minPrice: undefined }),
    });
  }
  if (params.maxPrice !== undefined) {
    activeChips.push({
      key: "maxPrice",
      label: `Max: ${formatBDT(params.maxPrice * 100)}`,
      removeHref: shopHrefWith(params, { maxPrice: undefined }),
    });
  }
  if (params.inStock) {
    activeChips.push({
      key: "inStock",
      label: "In stock only",
      removeHref: shopHrefWith(params, { inStock: false }),
    });
  }
  if (params.discounted) {
    activeChips.push({
      key: "discounted",
      label: "On offer",
      removeHref: shopHrefWith(params, { discounted: false }),
    });
  }

  const hasCategoryOption = categories.some((item) => item.slug === category);
  const hasStoreOption = stores.some((item) => item.slug === store);

  return (
    <aside
      aria-label="Product filters"
      aria-busy={isPending || undefined}
      className="h-fit rounded-2xl border border-line bg-paper p-5 shadow-soft sm:p-6"
    >
      <p role="status" aria-live="polite" className="sr-only">
        {isPending ? "Updating products…" : ""}
      </p>

      <h2 className="text-base font-bold tracking-[-0.015em] text-forest">Refine your shop</h2>

      <div className="mt-5 space-y-5">
        <form role="search" aria-label="Search products" onSubmit={handleSearchSubmit} noValidate>
          <Label htmlFor="shop-search" className={controlLabel}>
            Search products
          </Label>
          <div className="mt-2 flex items-center gap-2">
            <Input
              id="shop-search"
              name="q"
              type="search"
              value={searchDraft}
              onChange={(event) => {
                setSearchDraft(event.target.value);
                if (searchError) setSearchError(null);
              }}
              placeholder="Rice, mango, ghee…"
              maxLength={MAX_SEARCH_LENGTH}
              enterKeyHint="search"
              autoComplete="off"
              aria-invalid={searchError ? true : undefined}
              aria-describedby={searchError ? "shop-search-error" : undefined}
              className="min-w-0 flex-1"
            />
            <Button type="submit" className="h-11 shrink-0 px-4">
              <Search aria-hidden="true" />
              Search
            </Button>
          </div>
          {searchError ? (
            <p
              id="shop-search-error"
              role="alert"
              className="mt-2 flex items-start gap-1.5 text-xs font-medium leading-relaxed text-danger"
            >
              <TriangleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
              <span>{searchError}</span>
            </p>
          ) : null}
        </form>

        <div>
          <Label htmlFor="shop-category" className={controlLabel}>
            Category
          </Label>
          <Select
            id="shop-category"
            name="category"
            className="mt-2"
            value={category}
            onChange={(event: ChangeEvent<HTMLSelectElement>) => {
              const value = event.target.value;
              setCategory(value);
              pushParams({ category: value || undefined });
            }}
          >
            <option value="">All categories</option>
            {categories.map((item) => (
              <option key={item.slug} value={item.slug}>
                {item.name}
              </option>
            ))}
            {category && !hasCategoryOption ? <option value={category}>{category}</option> : null}
          </Select>
        </div>

        <div>
          <Label htmlFor="shop-store" className={controlLabel}>
            Store
          </Label>
          <Select
            id="shop-store"
            name="store"
            className="mt-2"
            value={store}
            onChange={(event: ChangeEvent<HTMLSelectElement>) => {
              const value = event.target.value;
              setStore(value);
              pushParams({ store: value || undefined });
            }}
          >
            <option value="">All stores</option>
            {stores.map((item) => (
              <option key={item.slug} value={item.slug}>
                {item.name}
              </option>
            ))}
            {store && !hasStoreOption ? <option value={store}>{store}</option> : null}
          </Select>
        </div>

        <div>
          <Label htmlFor="shop-sort" className={controlLabel}>
            Sort by
          </Label>
          <Select
            id="shop-sort"
            name="sort"
            className="mt-2"
            value={sort}
            onChange={(event: ChangeEvent<HTMLSelectElement>) => {
              const value = event.target.value as ProductSort;
              setSort(value);
              pushParams({ sort: value });
            }}
          >
            {PRODUCT_SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </div>

        <fieldset className="space-y-3 border-t border-line pt-5">
          <legend className="sr-only">Availability and offers</legend>
          <label
            htmlFor="shop-in-stock"
            className="flex cursor-pointer items-center gap-3 text-sm font-semibold text-forest"
          >
            <input
              id="shop-in-stock"
              name="inStock"
              type="checkbox"
              checked={inStock}
              onChange={(event: ChangeEvent<HTMLInputElement>) => {
                const checked = event.target.checked;
                setInStock(checked);
                pushParams({ inStock: checked });
              }}
              className="size-4.5 rounded border-line-strong accent-forest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2"
            />
            In stock only
          </label>
          <label
            htmlFor="shop-discounted"
            className="flex cursor-pointer items-center gap-3 text-sm font-semibold text-forest"
          >
            <input
              id="shop-discounted"
              name="discounted"
              type="checkbox"
              checked={discounted}
              onChange={(event: ChangeEvent<HTMLInputElement>) => {
                const checked = event.target.checked;
                setDiscounted(checked);
                pushParams({ discounted: checked });
              }}
              className="size-4.5 rounded border-line-strong accent-forest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2"
            />
            On offer
          </label>
        </fieldset>

        <form
          aria-label="Price range"
          onSubmit={handlePriceSubmit}
          noValidate
          className="space-y-3 border-t border-line pt-5"
        >
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="shop-min-price" className={controlLabel}>
                Min price (৳)
              </Label>
              <Input
                id="shop-min-price"
                name="minPrice"
                type="number"
                inputMode="numeric"
                min={0}
                max={MAX_PRICE_TAKA}
                step={1}
                placeholder="0"
                value={minDraft}
                onChange={(event) => {
                  setMinDraft(event.target.value);
                  if (priceError) setPriceError(null);
                }}
                aria-invalid={priceError ? true : undefined}
                aria-describedby={priceError ? "shop-price-error" : undefined}
                className="mt-2"
              />
            </div>
            <div>
              <Label htmlFor="shop-max-price" className={controlLabel}>
                Max price (৳)
              </Label>
              <Input
                id="shop-max-price"
                name="maxPrice"
                type="number"
                inputMode="numeric"
                min={0}
                max={MAX_PRICE_TAKA}
                step={1}
                placeholder="Any"
                value={maxDraft}
                onChange={(event) => {
                  setMaxDraft(event.target.value);
                  if (priceError) setPriceError(null);
                }}
                aria-invalid={priceError ? true : undefined}
                aria-describedby={priceError ? "shop-price-error" : undefined}
                className="mt-2"
              />
            </div>
          </div>
          {priceError ? (
            <p
              id="shop-price-error"
              role="alert"
              className="flex items-start gap-1.5 rounded-lg bg-danger-soft px-3 py-2 text-xs font-medium leading-relaxed text-danger"
            >
              <TriangleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
              <span>{priceError}</span>
            </p>
          ) : null}
          <Button type="submit" variant="secondary" className="h-11 w-full">
            Apply price range
          </Button>
        </form>

        {activeChips.length > 0 ? (
          <div className="space-y-2.5 border-t border-line pt-5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">
                Active filters
              </p>
              {hasActiveFilters(params) ? (
                <Link
                  href="/shop"
                  scroll={false}
                  className="rounded-sm text-xs font-bold text-forest underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
                >
                  Clear all
                </Link>
              ) : null}
            </div>
            <ul role="list" aria-label="Active filters" className="flex flex-wrap gap-2">
              {activeChips.map((chip) => (
                <li key={chip.key}>
                  <Link
                    href={chip.removeHref}
                    scroll={false}
                    aria-label={`Remove filter: ${chip.label}`}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full border border-forest/15 bg-forest-soft/70 px-3 py-1.5 text-xs font-semibold text-forest transition-colors",
                      "hover:border-forest/30 hover:bg-leaf-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-paper",
                    )}
                  >
                    <span>{chip.label}</span>
                    <X className="size-3" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    </aside>
  );
}
