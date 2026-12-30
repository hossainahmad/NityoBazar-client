import { afterEach, describe, expect, it, vi } from "vitest";

import {
  buildAdminStoresQuery,
  buildAdminTransactionsQuery,
  createAdminCategoryRequest,
  createAdminStoreRequest,
  deleteAdminCategoryRequest,
  deleteAdminStoreRequest,
  fetchAdminAnalytics,
  fetchAdminCategories,
  fetchAdminOverview,
  fetchAdminStores,
  fetchAdminTransactions,
  updateAdminCategoryRequest,
  updateAdminStoreRequest,
} from "@/features/admin/admin-api";
import {
  makeAdminAnalytics,
  makeAdminCategory,
  makeAdminOverview,
  makeAdminStore,
  makeAdminTransaction,
} from "../../fixtures/admin";
import { errorEnvelope, okEnvelope, requestBody, stubFetch } from "../../helpers/fetch";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("admin tool query builders", () => {
  it("builds store queries with pagination, search and status", () => {
    expect(buildAdminStoresQuery()).toBe("page=1&limit=20");
    expect(buildAdminStoresQuery({ status: "all", q: "  " })).toBe("page=1&limit=20");

    const params = new URLSearchParams(
      buildAdminStoresQuery({ page: 2, limit: 10, q: " shonali ", status: "inactive" }),
    );
    expect(params.get("page")).toBe("2");
    expect(params.get("limit")).toBe("10");
    expect(params.get("search")).toBe("shonali");
    expect(params.get("status")).toBe("inactive");
  });

  it("builds transaction queries with pagination, search, status and method", () => {
    expect(buildAdminTransactionsQuery()).toBe("page=1&limit=20");
    expect(buildAdminTransactionsQuery({ status: "all", method: "all" })).toBe(
      "page=1&limit=20",
    );

    const params = new URLSearchParams(
      buildAdminTransactionsQuery({
        page: 3,
        limit: 10,
        q: " TXN-1 ",
        status: "failed",
        method: "sslcommerz",
      }),
    );
    expect(params.get("page")).toBe("3");
    expect(params.get("limit")).toBe("10");
    expect(params.get("search")).toBe("TXN-1");
    expect(params.get("status")).toBe("failed");
    expect(params.get("method")).toBe("sslcommerz");
  });
});

describe("admin overview and analytics API", () => {
  it("fetches the platform overview", async () => {
    const overview = makeAdminOverview();
    const fetchMock = stubFetch((url, init) => {
      if (url === "/api/admin/overview" && init.method === "GET") {
        return okEnvelope({ overview });
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    await expect(fetchAdminOverview()).resolves.toEqual(overview);
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/admin/overview",
      expect.objectContaining({ method: "GET", credentials: "include" }),
    );
  });

  it("fetches analytics for the selected day range", async () => {
    const analytics = makeAdminAnalytics();
    stubFetch((url, init) => {
      if (url === "/api/admin/analytics?days=30" && init.method === "GET") {
        return okEnvelope({ analytics });
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    await expect(fetchAdminAnalytics(30)).resolves.toEqual(analytics);
  });

  it("rejects malformed overview and analytics payloads", async () => {
    stubFetch(() => okEnvelope({ overview: { totalOrders: 1 } }));
    await expect(fetchAdminOverview()).rejects.toMatchObject({
      status: 502,
      code: "INVALID_API_RESPONSE",
    });

    stubFetch(() => okEnvelope({ analytics: { salesByDay: [] } }));
    await expect(fetchAdminAnalytics(7)).rejects.toMatchObject({
      status: 502,
      code: "INVALID_API_RESPONSE",
    });
  });
});

describe("admin stores API", () => {
  it("fetches stores and normalizes pagination meta", async () => {
    const store = makeAdminStore();
    stubFetch((url, init) => {
      if (url === "/api/admin/stores?page=1&limit=10" && init.method === "GET") {
        return okEnvelope(
          { stores: [store] },
          { meta: { page: 1, limit: 10, total: 4, totalPages: 1 } },
        );
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    await expect(fetchAdminStores({ page: 1, limit: 10 })).resolves.toEqual({
      stores: [store],
      meta: { page: 1, limit: 10, total: 4, totalPages: 1 },
    });
  });

  it("creates, updates and deletes stores", async () => {
    const store = makeAdminStore();
    const fetchMock = stubFetch((url, init) => {
      if (url === "/api/admin/stores" && init.method === "POST") {
        return okEnvelope({ store }, { status: 201 });
      }
      if (url === "/api/admin/stores/store-1" && init.method === "PATCH") {
        return okEnvelope({ store: { ...store, name: "Updated Bazar" } });
      }
      if (url === "/api/admin/stores/store-1" && init.method === "DELETE") {
        return okEnvelope({ deleted: true, storeId: "store-1" });
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    const input = {
      name: "Shonali Bazar",
      slug: "shonali-bazar",
      address: "House 12, Road 5, Dhanmondi, Dhaka",
      phone: "+880 1711-000103",
      managerId: "manager-1",
      isActive: true,
    };

    await expect(createAdminStoreRequest(input)).resolves.toEqual(store);
    expect(requestBody(fetchMock.mock.calls[0]![1] as RequestInit)).toEqual(input);

    await expect(
      updateAdminStoreRequest("store-1", { name: "Updated Bazar" }),
    ).resolves.toMatchObject({ name: "Updated Bazar" });
    expect(requestBody(fetchMock.mock.calls[1]![1] as RequestInit)).toEqual({
      name: "Updated Bazar",
    });

    await expect(deleteAdminStoreRequest("store-1")).resolves.toEqual({
      deleted: true,
      storeId: "store-1",
    });
  });

  it("surfaces conflict codes such as STORE_HAS_DEPENDENCIES", async () => {
    stubFetch(() => errorEnvelope(409, "STORE_HAS_DEPENDENCIES", "Store has products."));
    await expect(deleteAdminStoreRequest("store-1")).rejects.toMatchObject({
      status: 409,
      code: "STORE_HAS_DEPENDENCIES",
    });
  });

  it("rejects malformed store responses", async () => {
    stubFetch(() => okEnvelope({ stores: "nope" }));
    await expect(fetchAdminStores()).rejects.toMatchObject({
      status: 502,
      code: "INVALID_API_RESPONSE",
    });

    stubFetch(() => okEnvelope({}));
    await expect(
      createAdminStoreRequest({ name: "A", slug: "a", address: "B", phone: "C" }),
    ).rejects.toMatchObject(
      { status: 502, code: "INVALID_API_RESPONSE" },
    );
  });
});

describe("admin categories API", () => {
  it("fetches, creates, updates and deletes categories", async () => {
    const category = makeAdminCategory();
    const fetchMock = stubFetch((url, init) => {
      if (url === "/api/admin/categories" && init.method === "GET") {
        return okEnvelope({ categories: [category] });
      }
      if (url === "/api/admin/categories" && init.method === "POST") {
        return okEnvelope({ category }, { status: 201 });
      }
      if (url === "/api/admin/categories/cat-1" && init.method === "PATCH") {
        return okEnvelope({ category: { ...category, name: "Vegetables" } });
      }
      if (url === "/api/admin/categories/cat-1" && init.method === "DELETE") {
        return okEnvelope({ deleted: true, categoryId: "cat-1" });
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    await expect(fetchAdminCategories()).resolves.toEqual([category]);
    await expect(
      createAdminCategoryRequest({ name: "Fresh Vegetables", slug: "fresh-vegetables" }),
    ).resolves.toEqual(category);
    await expect(
      updateAdminCategoryRequest("cat-1", { name: "Vegetables" }),
    ).resolves.toMatchObject({ name: "Vegetables" });
    await expect(deleteAdminCategoryRequest("cat-1")).resolves.toEqual({
      deleted: true,
      categoryId: "cat-1",
    });
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });

  it("rejects malformed categories responses and surfaces dependency conflicts", async () => {
    stubFetch(() => okEnvelope({ categories: null }));
    await expect(fetchAdminCategories()).rejects.toMatchObject({
      status: 502,
      code: "INVALID_API_RESPONSE",
    });

    stubFetch(() => errorEnvelope(409, "CATEGORY_HAS_PRODUCTS", "Category has products."));
    await expect(deleteAdminCategoryRequest("cat-1")).rejects.toMatchObject({
      status: 409,
      code: "CATEGORY_HAS_PRODUCTS",
    });
  });
});

describe("admin transactions API", () => {
  it("fetches the transaction ledger with normalized pagination meta", async () => {
    const transaction = makeAdminTransaction();
    stubFetch((url, init) => {
      if (
        url === "/api/admin/transactions?page=2&limit=10&status=success&method=cod" &&
        init.method === "GET"
      ) {
        return okEnvelope({ transactions: [transaction] });
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    await expect(
      fetchAdminTransactions({ page: 2, limit: 10, status: "success", method: "cod" }),
    ).resolves.toEqual({
      transactions: [transaction],
      meta: { page: 2, limit: 10, total: 1, totalPages: 1 },
    });
  });

  it("rejects malformed transaction lists", async () => {
    stubFetch(() => okEnvelope({ transactions: {} }));
    await expect(fetchAdminTransactions()).rejects.toMatchObject({
      status: 502,
      code: "INVALID_API_RESPONSE",
    });
  });
});
