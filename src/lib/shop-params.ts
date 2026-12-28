/**
 * Shop URL contract. Filters live in the query string so every view is
 * shareable, bookmarkable and rendered on the server: `?q=`, `?category=`,
 * `?store=`, `?minPrice=` / `?maxPrice=` (whole taka), `?inStock=1`,
 * `?discounted=1`, `?sort=`, `?page=`.
 */
export const PRODUCT_SORTS = [
  "relevance",
  "featured",
  "newest",
  "price_asc",
  "price_desc",
  "discount",
  "name_asc",
] as const;

export type ProductSort = (typeof PRODUCT_SORTS)[number];

export const SHOP_PAGE_SIZE = 12;
/** Mirrors the API's maximum price (৳10,00,000) expressed in whole taka. */
export const MAX_PRICE_TAKA = 1_000_000;
export const MAX_SEARCH_LENGTH = 100;

export const PRODUCT_SORT_OPTIONS: ReadonlyArray<{ value: ProductSort; label: string }> = [
  { value: "relevance", label: "Relevance" },
  { value: "featured", label: "Featured" },
  { value: "newest", label: "Newest" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
  { value: "discount", label: "Biggest discount" },
  { value: "name_asc", label: "Name: A–Z" },
];

export type ShopParams = {
  q?: string;
  category?: string;
  store?: string;
  /** Whole taka. */
  minPrice?: number;
  /** Whole taka. */
  maxPrice?: number;
  inStock: boolean;
  discounted: boolean;
  sort: ProductSort;
  page: number;
};

export type SearchParamsRecord = Record<string, string | string[] | undefined>;
export type SearchParamsInput = URLSearchParams | SearchParamsRecord;

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function readFirst(input: SearchParamsInput, key: string): string | undefined {
  if (input instanceof URLSearchParams) return input.get(key) ?? undefined;
  const value = input[key];
  if (Array.isArray(value)) return value[0];
  return value;
}

function readTrimmed(input: SearchParamsInput, key: string): string {
  return (readFirst(input, key) ?? "").trim();
}

function isProductSort(value: string): value is ProductSort {
  return (PRODUCT_SORTS as readonly string[]).includes(value);
}

/** Parses a whole-taka price input. Returns `undefined` for blanks or invalid values. */
export function parseTakaInput(value: string | null | undefined): number | undefined {
  if (value == null) return undefined;

  const normalized = value.replace(/[৳,\s]/g, "");
  if (!/^\d+$/.test(normalized)) return undefined;

  const amount = Number(normalized);
  if (!Number.isSafeInteger(amount) || amount < 0 || amount > MAX_PRICE_TAKA) return undefined;
  return amount;
}

/** Parses a positive integer page number; anything else falls back to page 1. */
export function parsePageNumber(value: string | null | undefined): number {
  if (value == null) return 1;

  const normalized = value.trim();
  if (!/^\d+$/.test(normalized)) return 1;

  const page = Number(normalized);
  return Number.isSafeInteger(page) && page >= 1 ? page : 1;
}

/**
 * Normalises raw URL search params into the canonical shop state. Invalid or
 * out-of-range values are ignored rather than failing the page, and an inverted
 * price range drops both bounds so the catalogue still renders.
 */
export function parseShopParams(input: SearchParamsInput = {}): ShopParams {
  const rawQuery = readTrimmed(input, "q");
  const q = rawQuery.length > 0 && rawQuery.length <= MAX_SEARCH_LENGTH ? rawQuery : undefined;

  const rawCategory = readTrimmed(input, "category").toLowerCase();
  const category = SLUG_PATTERN.test(rawCategory) ? rawCategory : undefined;

  const rawStore = readTrimmed(input, "store").toLowerCase();
  const store = SLUG_PATTERN.test(rawStore) ? rawStore : undefined;

  let minPrice = parseTakaInput(readFirst(input, "minPrice"));
  let maxPrice = parseTakaInput(readFirst(input, "maxPrice"));
  if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
    minPrice = undefined;
    maxPrice = undefined;
  }

  const rawSort = readTrimmed(input, "sort");
  const sort: ProductSort = isProductSort(rawSort) ? rawSort : "relevance";

  const params: ShopParams = {
    inStock: readTrimmed(input, "inStock") === "1",
    discounted: readTrimmed(input, "discounted") === "1",
    sort,
    page: parsePageNumber(readFirst(input, "page")),
  };

  if (q) params.q = q;
  if (category) params.category = category;
  if (store) params.store = store;
  if (minPrice !== undefined) params.minPrice = minPrice;
  if (maxPrice !== undefined) params.maxPrice = maxPrice;

  return params;
}

/** Builds the canonical, shareable `/shop` URL (defaults are omitted). */
export function buildShopHref(params: Partial<ShopParams> = {}): string {
  const search = new URLSearchParams();

  const q = params.q?.trim();
  if (q) search.set("q", q);

  const category = params.category?.trim().toLowerCase();
  if (category) search.set("category", category);

  const store = params.store?.trim().toLowerCase();
  if (store) search.set("store", store);

  if (params.minPrice !== undefined) search.set("minPrice", String(params.minPrice));
  if (params.maxPrice !== undefined) search.set("maxPrice", String(params.maxPrice));
  if (params.inStock) search.set("inStock", "1");
  if (params.discounted) search.set("discounted", "1");
  if (params.sort && params.sort !== "relevance") search.set("sort", params.sort);
  if (params.page !== undefined && params.page > 1) search.set("page", String(Math.floor(params.page)));

  const query = search.toString();
  return query ? `/shop?${query}` : "/shop";
}

/**
 * Applies a partial change to the current filters. Changing any filter resets
 * pagination to page 1 unless the patch explicitly targets `page`.
 */
export function shopHrefWith(
  params: ShopParams,
  patch: Partial<ShopParams>,
): string {
  const next: ShopParams = { ...params, ...patch };
  if (!("page" in patch)) next.page = 1;
  return buildShopHref(next);
}

/** True when any narrowing filter (not sort or pagination) is active. */
export function hasActiveFilters(params: ShopParams): boolean {
  return Boolean(
    params.q ||
      params.category ||
      params.store ||
      params.minPrice !== undefined ||
      params.maxPrice !== undefined ||
      params.inStock ||
      params.discounted,
  );
}

export type PaginationItem = number | "ellipsis";

/**
 * Produces pagination tokens with at most one neighbour on each side of the
 * current page, first/last always present and ellipses for skipped ranges.
 */
export function getPaginationItems(current: number, totalPages: number): PaginationItem[] {
  if (!Number.isFinite(totalPages) || totalPages < 1) return [];

  const total = Math.floor(totalPages);
  const active = Math.min(Math.max(1, Math.floor(Number.isFinite(current) ? current : 1)), total);

  if (total <= 7) return Array.from({ length: total }, (_, index) => index + 1);

  const pages = new Set<number>([1, total, active - 1, active, active + 1]);
  if (active <= 4) {
    pages.add(2);
    pages.add(3);
    pages.add(4);
    pages.add(5);
  }
  if (active >= total - 3) {
    pages.add(total - 4);
    pages.add(total - 3);
    pages.add(total - 2);
    pages.add(total - 1);
  }

  const sorted = [...pages].filter((page) => page >= 1 && page <= total).sort((a, b) => a - b);
  const items: PaginationItem[] = [];
  let previous = 0;
  for (const page of sorted) {
    if (previous > 0 && page - previous > 1) items.push("ellipsis");
    items.push(page);
    previous = page;
  }
  return items;
}
