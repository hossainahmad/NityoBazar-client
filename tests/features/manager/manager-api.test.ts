import { afterEach, describe, expect, it, vi } from "vitest";

import {
  buildManagerOrdersQuery,
  buildManagerProductsQuery,
  createManagerProductRequest,
  deleteManagerProductRequest,
  fetchManagerCategoryOptions,
  fetchManagerOrder,
  fetchManagerOrders,
  fetchManagerOverview,
  fetchManagerProduct,
  fetchManagerProducts,
  fetchManagerStore,
  updateManagerInventoryRequest,
  updateManagerOrderStatusRequest,
  updateManagerProductRequest,
  updateManagerStoreRequest,
} from "@/features/manager/manager-api";
import {
  makeManagerOrder,
  makeManagerOverview,
  makeManagerOverviewResult,
  makeManagerProduct,
  makeManagerStore,
} from "../../fixtures/manager";
import {
  errorEnvelope,
  okEnvelope,
  requestBody,
  stubFetch,
} from "../../helpers/fetch";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("manager query builders", () => {
  it("defaults the product query to page 1, limit 12 and omits default filters", () => {
    expect(buildManagerProductsQuery()).toBe("page=1&limit=12");
    expect(
      buildManagerProductsQuery({ status: "all", sort: "newest", q: "   " }),
    ).toBe("page=1&limit=12");
  });

  it("encodes product search, category, status and sort filters", () => {
    const query = buildManagerProductsQuery({
      page: 2,
      limit: 12,
      q: "  fresh tomatoes  ",
      category: "vegetables",
      status: "low_stock",
      sort: "price_asc",
    });
    const params = new URLSearchParams(query);
    expect(params.get("page")).toBe("2");
    expect(params.get("limit")).toBe("12");
    expect(params.get("q")).toBe("fresh tomatoes");
    expect(params.get("category")).toBe("vegetables");
    expect(params.get("status")).toBe("low_stock");
    expect(params.get("sort")).toBe("price_asc");
  });

  it("defaults the order query to page 1, limit 10 and omits the all-status filter", () => {
    expect(buildManagerOrdersQuery()).toBe("page=1&limit=10");
    expect(buildManagerOrdersQuery({ status: "all", q: " " })).toBe("page=1&limit=10");
    expect(
      buildManagerOrdersQuery({ page: 3, q: " NB-2026 ", status: "delivered" }),
    ).toBe("page=3&limit=10&q=NB-2026&status=delivered");
  });
});

describe("fetchManagerCategoryOptions", () => {
  it("GETs /api/categories and keeps valid id/name/slug options", async () => {
    const fetchMock = stubFetch((url) => {
      if (url === "/api/categories") {
        return okEnvelope({
          categories: [
            { id: "cat-1", name: "Vegetables", slug: "vegetables", productCount: 4 },
            { id: 2, name: "Broken", slug: "broken" },
            { id: "cat-2", name: "Fruits" },
            { id: "cat-3", name: "Dairy", slug: "dairy" },
          ],
        });
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    await expect(fetchManagerCategoryOptions()).resolves.toEqual([
      { id: "cat-1", name: "Vegetables", slug: "vegetables" },
      { id: "cat-3", name: "Dairy", slug: "dairy" },
    ]);
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/categories",
      expect.objectContaining({ method: "GET", credentials: "include" }),
    );
  });

  it("returns an empty list when categories are missing or not an array", async () => {
    stubFetch(() => okEnvelope({}));
    await expect(fetchManagerCategoryOptions()).resolves.toEqual([]);

    stubFetch(() => okEnvelope({ categories: "nope" }));
    await expect(fetchManagerCategoryOptions()).resolves.toEqual([]);
  });
});

describe("overview and store", () => {
  it("fetchManagerOverview GETs /api/manager/overview and unwraps overview + store", async () => {
    const result = makeManagerOverviewResult();
    const fetchMock = stubFetch((url, init) => {
      if (url === "/api/manager/overview" && init.method === "GET") {
        return okEnvelope(result);
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    await expect(fetchManagerOverview()).resolves.toEqual(result);
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/manager/overview",
      expect.objectContaining({ method: "GET", credentials: "include" }),
    );
  });

  it("fetchManagerOverview throws INVALID_API_RESPONSE when overview or store is missing", async () => {
    stubFetch(() => okEnvelope({ overview: makeManagerOverview() }));
    await expect(fetchManagerOverview()).rejects.toMatchObject({
      status: 502,
      code: "INVALID_API_RESPONSE",
      message: "The manager service returned an unexpected response.",
    });

    stubFetch(() => okEnvelope({ store: makeManagerStore() }));
    await expect(fetchManagerOverview()).rejects.toMatchObject({
      status: 502,
      code: "INVALID_API_RESPONSE",
    });
  });

  it("fetchManagerStore GETs and unwraps the assigned store", async () => {
    const store = makeManagerStore();
    stubFetch((url, init) => {
      if (url === "/api/manager/store" && init.method === "GET") {
        return okEnvelope({ store });
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    await expect(fetchManagerStore()).resolves.toEqual(store);
  });

  it("updateManagerStoreRequest PATCHes the store and throws on an unexpected payload", async () => {
    const updated = makeManagerStore({ name: "Shonali Bazar Express", description: null });
    const fetchMock = stubFetch((url, init) => {
      if (url === "/api/manager/store" && init.method === "PATCH") {
        return okEnvelope({ store: updated });
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    await expect(
      updateManagerStoreRequest({ name: "Shonali Bazar Express", description: null }),
    ).resolves.toEqual(updated);
    const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(requestBody(init)).toEqual({ name: "Shonali Bazar Express", description: null });

    stubFetch(() => okEnvelope({}));
    await expect(updateManagerStoreRequest({ name: "X" })).rejects.toMatchObject({
      status: 502,
      code: "INVALID_API_RESPONSE",
      message: "The store service returned an unexpected response.",
    });
  });
});

describe("manager products and inventory", () => {
  it("fetchManagerProducts builds the query, unwraps products and keeps server meta", async () => {
    const products = [makeManagerProduct()];
    const meta = { page: 2, limit: 12, total: 25, totalPages: 3 };
    const fetchMock = stubFetch((url) => {
      if (url.startsWith("/api/manager/products?")) {
        return okEnvelope({ products }, { meta });
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    await expect(fetchManagerProducts({ page: 2, q: "tomato" })).resolves.toEqual({
      products,
      meta,
    });
    const [url] = fetchMock.mock.calls[0] as [string];
    expect(url).toBe("/api/manager/products?page=2&limit=12&q=tomato");
  });

  it("fetchManagerProducts tolerates missing payloads and derives fallback meta", async () => {
    stubFetch(() => okEnvelope({}));
    await expect(fetchManagerProducts({ page: 3, limit: 12 })).resolves.toEqual({
      products: [],
      meta: { page: 3, limit: 12, total: 0, totalPages: 0 },
    });

    stubFetch(() => okEnvelope({ products: "not-an-array" }, { meta: { total: 25 } }));
    await expect(fetchManagerProducts()).resolves.toEqual({
      products: [],
      meta: { page: 1, limit: 12, total: 25, totalPages: 3 },
    });
  });

  it("fetchManagerProduct encodes the id and validates the response", async () => {
    const product = makeManagerProduct({ id: "product/a b" });
    const fetchMock = stubFetch((url) => {
      if (url === "/api/manager/products/product%2Fa%20b") {
        return okEnvelope({ product });
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    await expect(fetchManagerProduct("product/a b")).resolves.toEqual(product);
    expect(fetchMock.mock.calls[0]?.[0]).toBe("/api/manager/products/product%2Fa%20b");

    stubFetch(() => okEnvelope({}));
    await expect(fetchManagerProduct("product-1")).rejects.toMatchObject({
      status: 502,
      code: "INVALID_API_RESPONSE",
      message: "The product service returned an unexpected response.",
    });
  });

  it("createManagerProductRequest POSTs the payload and unwraps the product", async () => {
    const product = makeManagerProduct();
    const input = {
      name: "Fresh Tomatoes",
      category: "cat-1",
      description: "Farm-fresh red tomatoes.",
      unit: "1 kg",
      regularPrice: 6000,
      discountedPrice: 5200,
      stock: 40,
      lowStockThreshold: 10,
      images: ["https://images.example.test/tomatoes.jpg"],
      isActive: true,
    };
    const fetchMock = stubFetch((url, init) => {
      if (url === "/api/manager/products" && init.method === "POST") {
        return okEnvelope({ product }, { status: 201 });
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    await expect(createManagerProductRequest(input)).resolves.toEqual(product);
    const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(init.method).toBe("POST");
    expect(requestBody(init)).toEqual(input);

    stubFetch(() => okEnvelope({}));
    await expect(createManagerProductRequest(input)).rejects.toMatchObject({
      status: 502,
      code: "INVALID_API_RESPONSE",
    });
  });

  it("updateManagerProductRequest PATCHes the encoded product path", async () => {
    const product = makeManagerProduct({ name: "Ripe Tomatoes" });
    const fetchMock = stubFetch((url, init) => {
      if (url === "/api/manager/products/product%2F1" && init.method === "PATCH") {
        return okEnvelope({ product });
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    await expect(
      updateManagerProductRequest("product/1", { name: "Ripe Tomatoes" }),
    ).resolves.toEqual(product);
    const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(requestBody(init)).toEqual({ name: "Ripe Tomatoes" });

    stubFetch(() => okEnvelope({}));
    await expect(updateManagerProductRequest("product-1", { name: "X" })).rejects.toMatchObject({
      status: 502,
      code: "INVALID_API_RESPONSE",
    });
  });

  it("updateManagerInventoryRequest PATCHes the inventory endpoint", async () => {
    const product = makeManagerProduct({ stock: 0, inStock: false, lowStock: false });
    const fetchMock = stubFetch((url, init) => {
      if (url === "/api/manager/products/product-1/inventory" && init.method === "PATCH") {
        return okEnvelope({ product });
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    await expect(
      updateManagerInventoryRequest("product-1", { stock: 0, lowStockThreshold: 5 }),
    ).resolves.toEqual(product);
    const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(requestBody(init)).toEqual({ stock: 0, lowStockThreshold: 5 });

    stubFetch(() => okEnvelope({}));
    await expect(
      updateManagerInventoryRequest("product-1", { stock: 1 }),
    ).rejects.toMatchObject({ status: 502, code: "INVALID_API_RESPONSE" });
  });

  it("deleteManagerProductRequest DELETEs and validates the deleted flag", async () => {
    const fetchMock = stubFetch((url, init) => {
      if (url === "/api/manager/products/product%2F1" && init.method === "DELETE") {
        return okEnvelope({ deleted: true, productId: "product/1" });
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    await expect(deleteManagerProductRequest("product/1")).resolves.toEqual({
      deleted: true,
      productId: "product/1",
    });
    expect(fetchMock.mock.calls[0]?.[1]).toMatchObject({ method: "DELETE" });

    stubFetch(() => okEnvelope({ deleted: true }));
    await expect(deleteManagerProductRequest("product-9")).resolves.toEqual({
      deleted: true,
      productId: "product-9",
    });

    stubFetch(() => okEnvelope({ deleted: false }));
    await expect(deleteManagerProductRequest("product-1")).rejects.toMatchObject({
      status: 502,
      code: "INVALID_API_RESPONSE",
      message: "The product service returned an unexpected response.",
    });
  });
});

describe("manager orders", () => {
  it("fetchManagerOrders builds the query, returns orders and keeps server meta", async () => {
    const orders = [makeManagerOrder()];
    const meta = { page: 2, limit: 10, total: 12, totalPages: 2 };
    const fetchMock = stubFetch((url) => {
      if (url.startsWith("/api/manager/orders?")) {
        return okEnvelope({ orders }, { meta });
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    await expect(
      fetchManagerOrders({ page: 2, q: "NB-1", status: "pending" }),
    ).resolves.toEqual({ orders, meta });
    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      "/api/manager/orders?page=2&limit=10&q=NB-1&status=pending",
    );
  });

  it("fetchManagerOrders tolerates missing payloads and derives fallback meta", async () => {
    stubFetch(() => okEnvelope({}));
    await expect(fetchManagerOrders()).resolves.toEqual({
      orders: [],
      meta: { page: 1, limit: 10, total: 0, totalPages: 0 },
    });

    stubFetch(() =>
      okEnvelope({ orders: "not-an-array" }, { meta: { page: 2, total: 25 } }),
    );
    await expect(fetchManagerOrders({ page: 2 })).resolves.toEqual({
      orders: [],
      meta: { page: 2, limit: 10, total: 25, totalPages: 3 },
    });
  });

  it("fetchManagerOrder encodes the id and validates the order payload", async () => {
    const order = makeManagerOrder({ id: "order/a b" });
    const fetchMock = stubFetch((url) => {
      if (url === "/api/manager/orders/order%2Fa%20b") {
        return okEnvelope({ order });
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    await expect(fetchManagerOrder("order/a b")).resolves.toEqual(order);
    expect(fetchMock.mock.calls[0]?.[0]).toBe("/api/manager/orders/order%2Fa%20b");

    stubFetch(() => okEnvelope({}));
    await expect(fetchManagerOrder("order-1")).rejects.toMatchObject({
      status: 502,
      code: "INVALID_API_RESPONSE",
      message: "The order service returned an unexpected response.",
    });
  });

  it("updateManagerOrderStatusRequest trims notes, omits blanks and validates the response", async () => {
    const updated = makeManagerOrder({ status: "confirmed" });
    const fetchMock = stubFetch((url, init) => {
      if (url === "/api/manager/orders/order%2F1/status" && init.method === "PATCH") {
        return okEnvelope({ order: updated });
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    await expect(
      updateManagerOrderStatusRequest("order/1", { status: "confirmed", note: "  Packed  " }),
    ).resolves.toEqual(updated);
    expect(requestBody(fetchMock.mock.calls[0]?.[1] as RequestInit)).toEqual({
      status: "confirmed",
      note: "Packed",
    });

    fetchMock.mockClear();
    await updateManagerOrderStatusRequest("order/1", { status: "confirmed", note: "   " });
    expect(requestBody(fetchMock.mock.calls[0]?.[1] as RequestInit)).toEqual({
      status: "confirmed",
    });

    fetchMock.mockClear();
    await updateManagerOrderStatusRequest("order/1", { status: "confirmed" });
    expect(requestBody(fetchMock.mock.calls[0]?.[1] as RequestInit)).toEqual({
      status: "confirmed",
    });

    stubFetch(() => okEnvelope({}));
    await expect(
      updateManagerOrderStatusRequest("order-1", { status: "confirmed" }),
    ).rejects.toMatchObject({
      status: 502,
      code: "INVALID_API_RESPONSE",
      message: "The order service returned an unexpected response.",
    });
  });
});
