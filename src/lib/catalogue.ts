import { cookies } from "next/headers";
import { cache } from "react";

import { ApiError, apiGet, apiGetWithMeta } from "@/lib/api";
import type { ProductSort } from "@/lib/shop-params";
import type { SessionUser } from "@/types/auth";

/* -------------------------------------------------------------------------- */
/* API response types (mirroring server/src/modules/*)                        */
/* -------------------------------------------------------------------------- */

export type CatalogueRef = {
  id: string;
  name: string;
  slug: string;
};

export type ProductCategoryRef = CatalogueRef & { description?: string | null };

export type ProductStoreRef = CatalogueRef & {
  description?: string | null;
  logoUrl?: string | null;
  coverUrl?: string | null;
  address?: string;
  phone?: string;
  openingHours?: string | null;
};

export type ProductSummary = {
  id: string;
  name: string;
  slug: string;
  description: string;
  images: string[];
  unit: string;
  /** Integer poisha (1 BDT = 100 poisha). */
  regularPrice: number;
  /** Active discount price in poisha, or null when there is no discount. */
  discountedPrice: number | null;
  /** Selling price in poisha (discounted price when active, otherwise regular). */
  effectivePrice: number;
  discountPercent: number;
  stock: number;
  inStock: boolean;
  lowStock: boolean;
  category: CatalogueRef;
  store: CatalogueRef;
  createdAt: string;
  updatedAt: string;
};

export type ProductDetail = Omit<ProductSummary, "category" | "store"> & {
  category: CatalogueRef & { description: string | null };
  store: CatalogueRef & {
    description: string | null;
    logoUrl: string | null;
    coverUrl: string | null;
    address: string;
    phone: string;
    openingHours: string | null;
  };
};

export type CategorySummary = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  /** Lucide icon key (e.g. "carrot") mapped by the client icon registry. */
  icon: string | null;
  sortOrder: number;
  productCount: number;
};

export type StoreSummary = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  logoUrl: string | null;
  coverUrl: string | null;
  address: string;
  phone: string;
  openingHours: string | null;
  productCount: number;
  inStockCount: number;
  categoryCount: number;
};

export type PaginationMeta = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type ProductQuery = {
  /** Search term (max 100 characters). */
  q?: string;
  category?: string;
  store?: string;
  /** Poisha, applied to the effective selling price. */
  minPrice?: number;
  maxPrice?: number;
  inStock?: boolean;
  discounted?: boolean;
  sort?: ProductSort;
  page?: number;
  limit?: number;
};

export type StoreQuery = {
  sort?: "popular" | "name";
  limit?: number;
};

export type ProductListResult = {
  products: ProductSummary[];
  meta: PaginationMeta;
};

export type ProductDetailResult = {
  product: ProductDetail;
  related: ProductSummary[];
};

/* -------------------------------------------------------------------------- */
/* Query strings                                                              */
/* -------------------------------------------------------------------------- */

function buildProductsPath(query: ProductQuery = {}): string {
  const search = new URLSearchParams();

  const q = query.q?.trim();
  if (q) search.set("q", q);
  if (query.category) search.set("category", query.category);
  if (query.store) search.set("store", query.store);
  if (query.minPrice !== undefined) search.set("minPrice", String(query.minPrice));
  if (query.maxPrice !== undefined) search.set("maxPrice", String(query.maxPrice));
  if (query.inStock) search.set("inStock", "true");
  if (query.discounted) search.set("discounted", "true");
  if (query.sort) search.set("sort", query.sort);
  if (query.page !== undefined) search.set("page", String(query.page));
  if (query.limit !== undefined) search.set("limit", String(query.limit));

  const searchString = search.toString();
  return searchString ? `/api/products?${searchString}` : "/api/products";
}

function buildStoresPath(query: StoreQuery = {}): string {
  const search = new URLSearchParams();
  if (query.sort) search.set("sort", query.sort);
  if (query.limit !== undefined) search.set("limit", String(query.limit));
  const searchString = search.toString();
  return searchString ? `/api/stores?${searchString}` : "/api/stores";
}

function normalizeMeta(
  raw: Record<string, unknown> | undefined,
  fallback: { page: number; limit: number; count: number },
): PaginationMeta {
  const page = typeof raw?.page === "number" ? raw.page : fallback.page;
  const limit = typeof raw?.limit === "number" ? raw.limit : fallback.limit;
  const total = typeof raw?.total === "number" ? raw.total : fallback.count;
  const totalPages =
    typeof raw?.totalPages === "number" ? raw.totalPages : limit > 0 ? Math.ceil(total / limit) : 0;

  return { page, limit, total, totalPages };
}

/* -------------------------------------------------------------------------- */
/* Server-side fetch functions (request-deduplicated per render)              */
/* -------------------------------------------------------------------------- */

export const fetchProducts = cache(async (query: ProductQuery = {}): Promise<ProductListResult> => {
  const { data, meta } = await apiGetWithMeta<{ products: ProductSummary[] }>(buildProductsPath(query));
  const products = Array.isArray(data?.products) ? data.products : [];
  return {
    products,
    meta: normalizeMeta(meta, {
      page: query.page ?? 1,
      limit: query.limit ?? 12,
      count: products.length,
    }),
  };
});

export const fetchProduct = cache(async (slug: string): Promise<ProductDetailResult> => {
  const data = await apiGet<Partial<ProductDetailResult>>(
    `/api/products/${encodeURIComponent(slug)}`,
  );
  if (!data?.product) {
    throw new ApiError(502, "INVALID_API_RESPONSE", "The NityoBazar catalogue returned an unexpected response.");
  }
  return {
    product: data.product,
    related: Array.isArray(data.related) ? data.related : [],
  };
});

export const fetchCategories = cache(async (): Promise<CategorySummary[]> => {
  const data = await apiGet<{ categories: CategorySummary[] }>("/api/categories");
  return Array.isArray(data?.categories) ? data.categories : [];
});

export const fetchStores = cache(async (query: StoreQuery = {}): Promise<StoreSummary[]> => {
  const data = await apiGet<{ stores: StoreSummary[] }>(buildStoresPath(query));
  return Array.isArray(data?.stores) ? data.stores : [];
});

export const fetchStore = cache(async (slug: string): Promise<StoreSummary> => {
  const data = await apiGet<{ store?: StoreSummary }>(`/api/stores/${encodeURIComponent(slug)}`);
  if (!data?.store) {
    throw new ApiError(502, "INVALID_API_RESPONSE", "The NityoBazar catalogue returned an unexpected response.");
  }
  return data.store;
});

/**
 * Reads the signed-in user from the API using the incoming request cookies.
 * Returns null for visitors without a valid session; propagates network
 * failures so callers can distinguish "signed out" from "API unavailable".
 */
export const getServerSession = cache(async (): Promise<SessionUser | null> => {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();
  if (!cookieHeader) return null;

  try {
    const data = await apiGet<{ user: SessionUser }>("/api/auth/me", { cookieHeader });
    return data?.user ?? null;
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
});
