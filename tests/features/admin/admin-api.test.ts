import { afterEach, describe, expect, it, vi } from "vitest";

import {
  buildAdminManagersQuery,
  fetchAdminManagers,
  updateAdminManagerStatusRequest,
} from "@/features/admin/admin-api";
import type { AdminManager } from "@/types/admin";
import { errorEnvelope, okEnvelope, requestBody, stubFetch } from "../../helpers/fetch";

export function makeAdminManager(overrides: Partial<AdminManager> = {}): AdminManager {
  return {
    id: "manager-1",
    name: "Karim Manager",
    email: "manager@example.com",
    role: "manager",
    status: "pending",
    provider: "local",
    photoUrl: null,
    phone: null,
    createdAt: "2026-12-01T09:00:00.000Z",
    ...overrides,
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("buildAdminManagersQuery", () => {
  it("defaults to page 1, limit 20 and omits all-status and blank search filters", () => {
    expect(buildAdminManagersQuery()).toBe("page=1&limit=20");
    expect(buildAdminManagersQuery({ status: "all", q: "   " })).toBe("page=1&limit=20");
  });

  it("encodes pagination, search and status filters", () => {
    const query = buildAdminManagersQuery({
      page: 2,
      limit: 10,
      q: "  karim  ",
      status: "pending",
    });
    const params = new URLSearchParams(query);
    expect(params.get("page")).toBe("2");
    expect(params.get("limit")).toBe("10");
    expect(params.get("search")).toBe("karim");
    expect(params.get("status")).toBe("pending");
  });
});

describe("fetchAdminManagers", () => {
  it("GETs /api/admin/managers and normalizes pagination meta", async () => {
    const manager = makeAdminManager();
    const fetchMock = stubFetch((url, init) => {
      if (url === "/api/admin/managers?page=2&limit=10&status=pending" && init.method === "GET") {
        return okEnvelope(
          { managers: [manager] },
          { meta: { page: 2, limit: 10, total: 11, totalPages: 2 } },
        );
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    await expect(
      fetchAdminManagers({ page: 2, limit: 10, status: "pending" }),
    ).resolves.toEqual({
      managers: [manager],
      meta: { page: 2, limit: 10, total: 11, totalPages: 2 },
    });
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/admin/managers?page=2&limit=10&status=pending",
      expect.objectContaining({ method: "GET", credentials: "include" }),
    );
  });

  it("derives meta from the returned list when the envelope meta is missing", async () => {
    stubFetch(() => okEnvelope({ managers: [makeAdminManager(), makeAdminManager({ id: "manager-2" })] }));
    await expect(fetchAdminManagers({ page: 1, limit: 10 })).resolves.toMatchObject({
      meta: { page: 1, limit: 10, total: 2, totalPages: 1 },
    });
  });

  it("throws INVALID_API_RESPONSE when managers is missing or not an array", async () => {
    stubFetch(() => okEnvelope({}));
    await expect(fetchAdminManagers()).rejects.toMatchObject({
      status: 502,
      code: "INVALID_API_RESPONSE",
    });

    stubFetch(() => okEnvelope({ managers: "nope" }));
    await expect(fetchAdminManagers()).rejects.toMatchObject({
      status: 502,
      code: "INVALID_API_RESPONSE",
    });
  });
});

describe("updateAdminManagerStatusRequest", () => {
  it("PATCHes the manager status endpoint and returns the updated manager", async () => {
    const updated = makeAdminManager({ status: "active" });
    const fetchMock = stubFetch((url, init) => {
      if (url === "/api/admin/managers/manager-1/status" && init.method === "PATCH") {
        return okEnvelope({ manager: updated });
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    await expect(
      updateAdminManagerStatusRequest("manager-1", "active"),
    ).resolves.toEqual(updated);
    const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(init.method).toBe("PATCH");
    expect(requestBody(init)).toEqual({ status: "active" });
  });

  it("throws INVALID_API_RESPONSE when the response has no manager", async () => {
    stubFetch(() => okEnvelope({}));
    await expect(
      updateAdminManagerStatusRequest("manager-1", "inactive"),
    ).rejects.toMatchObject({ status: 502, code: "INVALID_API_RESPONSE" });
  });
});
