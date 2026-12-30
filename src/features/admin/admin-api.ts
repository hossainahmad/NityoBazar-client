import { ApiError, browserGetWithMeta, browserSend, type ApiMeta } from "@/lib/api";
import type {
  AdminManager,
  AdminManagerListParams,
  AdminPaginationMeta,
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
