import {
  ApiError,
  browserGet,
  browserGetWithMeta,
  browserSend,
  type ApiMeta,
} from "@/lib/api";
import type {
  ManagerInventoryUpdateInput,
  ManagerOrder,
  ManagerOrderListParams,
  ManagerOverviewResult,
  ManagerPaginationMeta,
  ManagerProduct,
  ManagerProductCreateInput,
  ManagerProductListParams,
  ManagerProductUpdateInput,
  ManagerStore,
  ManagerStoreUpdateInput,
} from "@/types/manager";

function ensureArray<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

function normalizeMeta(
  meta: ApiMeta | undefined,
  fallback: { page: number; limit: number; count: number },
): ManagerPaginationMeta {
  const page = typeof meta?.page === "number" ? meta.page : fallback.page;
  const limit = typeof meta?.limit === "number" ? meta.limit : fallback.limit;
  const total = typeof meta?.total === "number" ? meta.total : fallback.count;
  const totalPages =
    typeof meta?.totalPages === "number"
      ? meta.totalPages
      : limit > 0
        ? Math.ceil(total / limit)
        : 0;

  return { page, limit, total, totalPages };
}

function invalidResponse(service: string): ApiError {
  return new ApiError(
    502,
    "INVALID_API_RESPONSE",
    `The ${service} service returned an unexpected response.`,
  );
}

/* -------------------------------------------------------------------------- */
/* Query strings                                                              */
/* -------------------------------------------------------------------------- */

export function buildManagerProductsQuery(params: ManagerProductListParams = {}): string {
  const page = params.page ?? 1;
  const limit = params.limit ?? 12;
  const search = new URLSearchParams({ page: String(page), limit: String(limit) });
  const q = params.q?.trim();
  if (q) search.set("q", q);
  if (params.category) search.set("category", params.category);
  if (params.status && params.status !== "all") search.set("status", params.status);
  if (params.sort && params.sort !== "newest") search.set("sort", params.sort);
  return search.toString();
}

export function buildManagerOrdersQuery(params: ManagerOrderListParams = {}): string {
  const page = params.page ?? 1;
  const limit = params.limit ?? 10;
  const search = new URLSearchParams({ page: String(page), limit: String(limit) });
  const q = params.q?.trim();
  if (q) search.set("q", q);
  if (params.status && params.status !== "all") search.set("status", params.status);
  return search.toString();
}

/* -------------------------------------------------------------------------- */
/* Public category options                                                    */
/* -------------------------------------------------------------------------- */

export type ManagerCategoryOption = { id: string; name: string; slug: string };

export async function fetchManagerCategoryOptions(
  signal?: AbortSignal,
): Promise<ManagerCategoryOption[]> {
  const data = await browserGet<{
    categories?: Array<{ id?: unknown; name?: unknown; slug?: unknown }>;
  }>("/api/categories", { signal });
  if (!Array.isArray(data?.categories)) return [];

  return data.categories
    .filter(
      (category): category is { id: string; name: string; slug: string } =>
        typeof category.id === "string" &&
        typeof category.name === "string" &&
        typeof category.slug === "string",
    )
    .map((category) => ({ id: category.id, name: category.name, slug: category.slug }));
}

/* -------------------------------------------------------------------------- */
/* Overview and store                                                         */
/* -------------------------------------------------------------------------- */

export async function fetchManagerOverview(signal?: AbortSignal): Promise<ManagerOverviewResult> {
  const data = await browserGet<Partial<ManagerOverviewResult>>("/api/manager/overview", {
    signal,
  });
  if (!data?.overview || !data.store) {
    throw invalidResponse("manager");
  }
  return { overview: data.overview, store: data.store };
}

export async function fetchManagerStore(signal?: AbortSignal): Promise<ManagerStore> {
  const data = await browserGet<{ store?: ManagerStore }>("/api/manager/store", { signal });
  if (!data?.store) throw invalidResponse("store");
  return data.store;
}

export async function updateManagerStoreRequest(
  input: ManagerStoreUpdateInput,
): Promise<ManagerStore> {
  const data = await browserSend<{ store?: ManagerStore }>("/api/manager/store", {
    method: "PATCH",
    body: input,
  });
  if (!data?.store) throw invalidResponse("store");
  return data.store;
}

/* -------------------------------------------------------------------------- */
/* Products and inventory                                                     */
/* -------------------------------------------------------------------------- */

export async function fetchManagerProducts(
  params: ManagerProductListParams = {},
  signal?: AbortSignal,
): Promise<{ products: ManagerProduct[]; meta: ManagerPaginationMeta }> {
  const query = buildManagerProductsQuery(params);
  const { data, meta } = await browserGetWithMeta<{ products?: ManagerProduct[] }>(
    `/api/manager/products?${query}`,
    { signal },
  );
  const products = ensureArray<ManagerProduct>(data?.products);
  return {
    products,
    meta: normalizeMeta(meta, {
      page: params.page ?? 1,
      limit: params.limit ?? 12,
      count: products.length,
    }),
  };
}

export async function fetchManagerProduct(
  productId: string,
  signal?: AbortSignal,
): Promise<ManagerProduct> {
  const data = await browserGet<{ product?: ManagerProduct }>(
    `/api/manager/products/${encodeURIComponent(productId)}`,
    { signal },
  );
  if (!data?.product) throw invalidResponse("product");
  return data.product;
}

export async function createManagerProductRequest(
  input: ManagerProductCreateInput,
): Promise<ManagerProduct> {
  const data = await browserSend<{ product?: ManagerProduct }>("/api/manager/products", {
    method: "POST",
    body: input,
  });
  if (!data?.product) throw invalidResponse("product");
  return data.product;
}

export async function updateManagerProductRequest(
  productId: string,
  input: ManagerProductUpdateInput,
): Promise<ManagerProduct> {
  const data = await browserSend<{ product?: ManagerProduct }>(
    `/api/manager/products/${encodeURIComponent(productId)}`,
    { method: "PATCH", body: input },
  );
  if (!data?.product) throw invalidResponse("product");
  return data.product;
}

export async function updateManagerInventoryRequest(
  productId: string,
  input: ManagerInventoryUpdateInput,
): Promise<ManagerProduct> {
  const data = await browserSend<{ product?: ManagerProduct }>(
    `/api/manager/products/${encodeURIComponent(productId)}/inventory`,
    { method: "PATCH", body: input },
  );
  if (!data?.product) throw invalidResponse("product");
  return data.product;
}

export async function deleteManagerProductRequest(productId: string): Promise<{
  deleted: true;
  productId: string;
}> {
  const data = await browserSend<{ deleted?: boolean; productId?: string }>(
    `/api/manager/products/${encodeURIComponent(productId)}`,
    { method: "DELETE" },
  );
  if (data?.deleted !== true) throw invalidResponse("product");
  return { deleted: true, productId: data.productId ?? productId };
}

/* -------------------------------------------------------------------------- */
/* Orders                                                                     */
/* -------------------------------------------------------------------------- */

export async function fetchManagerOrders(
  params: ManagerOrderListParams = {},
  signal?: AbortSignal,
): Promise<{ orders: ManagerOrder[]; meta: ManagerPaginationMeta }> {
  const query = buildManagerOrdersQuery(params);
  const { data, meta } = await browserGetWithMeta<{ orders?: ManagerOrder[] }>(
    `/api/manager/orders?${query}`,
    { signal },
  );
  const orders = ensureArray<ManagerOrder>(data?.orders);
  return {
    orders,
    meta: normalizeMeta(meta, {
      page: params.page ?? 1,
      limit: params.limit ?? 10,
      count: orders.length,
    }),
  };
}

export async function fetchManagerOrder(
  orderId: string,
  signal?: AbortSignal,
): Promise<ManagerOrder> {
  const data = await browserGet<{ order?: ManagerOrder }>(
    `/api/manager/orders/${encodeURIComponent(orderId)}`,
    { signal },
  );
  if (!data?.order) throw invalidResponse("order");
  return data.order;
}

export async function updateManagerOrderStatusRequest(
  orderId: string,
  input: { status: ManagerOrder["status"]; note?: string },
): Promise<ManagerOrder> {
  const note = input.note?.trim();
  const data = await browserSend<{ order?: ManagerOrder }>(
    `/api/manager/orders/${encodeURIComponent(orderId)}/status`,
    {
      method: "PATCH",
      body: note ? { status: input.status, note } : { status: input.status },
    },
  );
  if (!data?.order) throw invalidResponse("order");
  return data.order;
}
