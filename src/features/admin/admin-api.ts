import { ApiError, browserGet, browserGetWithMeta, browserSend, type ApiMeta } from "@/lib/api";
import type {
  AdminAnalytics,
  AdminCategory,
  AdminCategoryInput,
  AdminManager,
  AdminManagerListParams,
  AdminOverview,
  AdminPaginationMeta,
  AdminStore,
  AdminStoreInput,
  AdminStoreListParams,
  AdminTransaction,
  AdminTransactionListParams,
} from "@/types/admin";

function normalizeMeta(
  meta: ApiMeta | undefined,
  fallback: { page: number; limit: number; count: number },
): AdminPaginationMeta {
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

function invalidResponse(): ApiError {
  return new ApiError(
    502,
    "INVALID_API_RESPONSE",
    "The admin service returned an unexpected response.",
  );
}

/* -------------------------------------------------------------------------- */
/* Managers                                                                   */
/* -------------------------------------------------------------------------- */

export function buildAdminManagersQuery(params: AdminManagerListParams = {}): string {
  const page = params.page ?? 1;
  const limit = params.limit ?? 20;
  const search = new URLSearchParams({ page: String(page), limit: String(limit) });
  const q = params.q?.trim();
  if (q) search.set("search", q);
  if (params.status && params.status !== "all") search.set("status", params.status);
  return search.toString();
}

export async function fetchAdminManagers(
  params: AdminManagerListParams = {},
  signal?: AbortSignal,
): Promise<{ managers: AdminManager[]; meta: AdminPaginationMeta }> {
  const query = buildAdminManagersQuery(params);
  const { data, meta } = await browserGetWithMeta<{ managers?: AdminManager[] }>(
    `/api/admin/managers?${query}`,
    { signal },
  );
  if (!Array.isArray(data?.managers)) throw invalidResponse();
  const managers = data.managers;
  return {
    managers,
    meta: normalizeMeta(meta, {
      page: params.page ?? 1,
      limit: params.limit ?? 20,
      count: managers.length,
    }),
  };
}

export async function updateAdminManagerStatusRequest(
  managerId: string,
  status: "active" | "inactive",
): Promise<AdminManager> {
  const data = await browserSend<{ manager?: AdminManager }>(
    `/api/admin/managers/${encodeURIComponent(managerId)}/status`,
    {
      method: "PATCH",
      body: { status },
    },
  );
  if (!data?.manager) throw invalidResponse();
  return data.manager;
}

/* -------------------------------------------------------------------------- */
/* Overview & analytics                                                       */
/* -------------------------------------------------------------------------- */

export async function fetchAdminOverview(signal?: AbortSignal): Promise<AdminOverview> {
  const data = await browserGet<{ overview?: AdminOverview }>("/api/admin/overview", { signal });
  const overview = data?.overview;
  if (!overview || !Array.isArray(overview.recentOrders)) throw invalidResponse();
  return overview;
}

export async function fetchAdminAnalytics(
  days: number,
  signal?: AbortSignal,
): Promise<AdminAnalytics> {
  const data = await browserGet<{ analytics?: AdminAnalytics }>(
    `/api/admin/analytics?days=${encodeURIComponent(String(days))}`,
    { signal },
  );
  const analytics = data?.analytics;
  if (
    !analytics ||
    !Array.isArray(analytics.salesByDay) ||
    !Array.isArray(analytics.ordersByStatus) ||
    !Array.isArray(analytics.revenueByStore) ||
    !Array.isArray(analytics.topProducts)
  ) {
    throw invalidResponse();
  }
  return analytics;
}

/* -------------------------------------------------------------------------- */
/* Stores                                                                     */
/* -------------------------------------------------------------------------- */

export function buildAdminStoresQuery(params: AdminStoreListParams = {}): string {
  const page = params.page ?? 1;
  const limit = params.limit ?? 20;
  const search = new URLSearchParams({ page: String(page), limit: String(limit) });
  const q = params.q?.trim();
  if (q) search.set("search", q);
  if (params.status && params.status !== "all") search.set("status", params.status);
  return search.toString();
}

export async function fetchAdminStores(
  params: AdminStoreListParams = {},
  signal?: AbortSignal,
): Promise<{ stores: AdminStore[]; meta: AdminPaginationMeta }> {
  const query = buildAdminStoresQuery(params);
  const { data, meta } = await browserGetWithMeta<{ stores?: AdminStore[] }>(
    `/api/admin/stores?${query}`,
    { signal },
  );
  if (!Array.isArray(data?.stores)) throw invalidResponse();
  const stores = data.stores;
  return {
    stores,
    meta: normalizeMeta(meta, {
      page: params.page ?? 1,
      limit: params.limit ?? 20,
      count: stores.length,
    }),
  };
}

export async function createAdminStoreRequest(input: AdminStoreInput): Promise<AdminStore> {
  const data = await browserSend<{ store?: AdminStore }>("/api/admin/stores", {
    method: "POST",
    body: input,
  });
  if (!data?.store) throw invalidResponse();
  return data.store;
}

export async function updateAdminStoreRequest(
  storeId: string,
  input: Partial<AdminStoreInput>,
): Promise<AdminStore> {
  const data = await browserSend<{ store?: AdminStore }>(
    `/api/admin/stores/${encodeURIComponent(storeId)}`,
    {
      method: "PATCH",
      body: input,
    },
  );
  if (!data?.store) throw invalidResponse();
  return data.store;
}

export async function deleteAdminStoreRequest(
  storeId: string,
): Promise<{ deleted: true; storeId: string }> {
  const data = await browserSend<{ deleted?: boolean; storeId?: string }>(
    `/api/admin/stores/${encodeURIComponent(storeId)}`,
    { method: "DELETE", body: {} },
  );
  if (data?.deleted !== true) throw invalidResponse();
  return { deleted: true, storeId: data.storeId ?? storeId };
}

/* -------------------------------------------------------------------------- */
/* Categories                                                                 */
/* -------------------------------------------------------------------------- */

export async function fetchAdminCategories(signal?: AbortSignal): Promise<AdminCategory[]> {
  const data = await browserGet<{ categories?: AdminCategory[] }>("/api/admin/categories", {
    signal,
  });
  if (!Array.isArray(data?.categories)) throw invalidResponse();
  return data.categories;
}

export async function createAdminCategoryRequest(
  input: AdminCategoryInput,
): Promise<AdminCategory> {
  const data = await browserSend<{ category?: AdminCategory }>("/api/admin/categories", {
    method: "POST",
    body: input,
  });
  if (!data?.category) throw invalidResponse();
  return data.category;
}

export async function updateAdminCategoryRequest(
  categoryId: string,
  input: Partial<AdminCategoryInput>,
): Promise<AdminCategory> {
  const data = await browserSend<{ category?: AdminCategory }>(
    `/api/admin/categories/${encodeURIComponent(categoryId)}`,
    {
      method: "PATCH",
      body: input,
    },
  );
  if (!data?.category) throw invalidResponse();
  return data.category;
}

export async function deleteAdminCategoryRequest(
  categoryId: string,
): Promise<{ deleted: true; categoryId: string }> {
  const data = await browserSend<{ deleted?: boolean; categoryId?: string }>(
    `/api/admin/categories/${encodeURIComponent(categoryId)}`,
    { method: "DELETE", body: {} },
  );
  if (data?.deleted !== true) throw invalidResponse();
  return { deleted: true, categoryId: data.categoryId ?? categoryId };
}

/* -------------------------------------------------------------------------- */
/* Transactions                                                               */
/* -------------------------------------------------------------------------- */

export function buildAdminTransactionsQuery(params: AdminTransactionListParams = {}): string {
  const page = params.page ?? 1;
  const limit = params.limit ?? 20;
  const search = new URLSearchParams({ page: String(page), limit: String(limit) });
  const q = params.q?.trim();
  if (q) search.set("search", q);
  if (params.status && params.status !== "all") search.set("status", params.status);
  if (params.method && params.method !== "all") search.set("method", params.method);
  return search.toString();
}

export async function fetchAdminTransactions(
  params: AdminTransactionListParams = {},
  signal?: AbortSignal,
): Promise<{ transactions: AdminTransaction[]; meta: AdminPaginationMeta }> {
  const query = buildAdminTransactionsQuery(params);
  const { data, meta } = await browserGetWithMeta<{ transactions?: AdminTransaction[] }>(
    `/api/admin/transactions?${query}`,
    { signal },
  );
  if (!Array.isArray(data?.transactions)) throw invalidResponse();
  const transactions = data.transactions;
  return {
    transactions,
    meta: normalizeMeta(meta, {
      page: params.page ?? 1,
      limit: params.limit ?? 20,
      count: transactions.length,
    }),
  };
}
