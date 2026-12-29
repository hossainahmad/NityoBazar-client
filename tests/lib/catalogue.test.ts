import { beforeEach, describe, expect, it, vi } from "vitest";

const api = vi.hoisted(() => ({
  apiGet: vi.fn(),
  apiGetWithMeta: vi.fn(),
}));

const headers = vi.hoisted(() => ({
  cookies: vi.fn(),
}));

vi.mock("@/lib/api", () => ({
  ApiError: class ApiError extends Error {
    readonly status: number;
    readonly code: string;
    readonly details?: unknown;

    constructor(status: number, code: string, message: string, details?: unknown) {
      super(message);
      this.name = "ApiError";
      this.status = status;
      this.code = code;
      this.details = details;
    }
  },
  apiGet: api.apiGet,
  apiGetWithMeta: api.apiGetWithMeta,
}));

vi.mock("next/headers", () => ({
  cookies: headers.cookies,
}));

import { ApiError } from "@/lib/api";
import {
  fetchCategories,
  fetchProduct,
  fetchProducts,
  fetchStore,
  fetchStores,
  getServerSession,
} from "@/lib/catalogue";
import type { SessionUser } from "@/types/auth";

function cookieStore(value: string) {
  return { toString: () => value };
}

beforeEach(() => {
  api.apiGet.mockReset();
  api.apiGetWithMeta.mockReset();
  headers.cookies.mockReset();
});

describe("fetchProducts", () => {
  it("requests the bare products endpoint and normalises pagination metadata", async () => {
    api.apiGetWithMeta.mockResolvedValue({
      data: { products: [{ id: "p1" }] },
      meta: { page: 1, limit: 12, total: 40, totalPages: 4 },
    });

    const result = await fetchProducts();

    expect(api.apiGetWithMeta).toHaveBeenCalledWith("/api/products");
    expect(result).toEqual({
      products: [{ id: "p1" }],
      meta: { page: 1, limit: 12, total: 40, totalPages: 4 },
    });
  });

  it("serialises every filter into API query parameter names", async () => {
    api.apiGetWithMeta.mockResolvedValue({ data: { products: [] }, meta: undefined });

    await fetchProducts({
      q: "  rice  ",
      category: "rice-grains",
      store: "meghna-grocery",
      minPrice: 5000,
      maxPrice: 20000,
      inStock: true,
      discounted: true,
      sort: "price_asc",
      page: 2,
      limit: 12,
    });

    expect(api.apiGetWithMeta).toHaveBeenCalledWith(
      "/api/products?q=rice&category=rice-grains&store=meghna-grocery&minPrice=5000&maxPrice=20000&inStock=true&discounted=true&sort=price_asc&page=2&limit=12",
    );
  });

  it("omits blank searches and inactive flags", async () => {
    api.apiGetWithMeta.mockResolvedValue({ data: { products: [] }, meta: undefined });

    await fetchProducts({ q: "   ", inStock: false, discounted: false, minPrice: 0 });

    expect(api.apiGetWithMeta).toHaveBeenCalledWith("/api/products?minPrice=0");
  });

  it("derives metadata when the API omits it", async () => {
    api.apiGetWithMeta.mockResolvedValue({
      data: { products: [{ id: "a" }, { id: "b" }] },
      meta: undefined,
    });

    const result = await fetchProducts({ page: 2, limit: 2 });

    expect(result.meta).toEqual({ page: 2, limit: 2, total: 2, totalPages: 1 });
  });

  it("tolerates malformed product lists and metadata", async () => {
    api.apiGetWithMeta.mockResolvedValue({
      data: { products: "not-an-array" },
      meta: { page: "two", limit: 10 },
    });

    const result = await fetchProducts({ page: 3, limit: 10 });

    expect(result.products).toEqual([]);
    expect(result.meta).toEqual({ page: 3, limit: 10, total: 0, totalPages: 0 });
  });

  it("propagates API failures", async () => {
    api.apiGetWithMeta.mockRejectedValue(new ApiError(503, "API_UNAVAILABLE", "Down"));

    await expect(fetchProducts()).rejects.toMatchObject({ status: 503, code: "API_UNAVAILABLE" });
  });
});

describe("fetchProduct", () => {
  it("returns the product with related items and encodes the slug", async () => {
    api.apiGet.mockResolvedValue({
      product: { id: "p1", slug: "fresh-tomatoes" },
      related: [{ id: "p2" }],
    });

    const result = await fetchProduct("fresh tomatoes");

    expect(api.apiGet).toHaveBeenCalledWith("/api/products/fresh%20tomatoes");
    expect(result).toEqual({
      product: { id: "p1", slug: "fresh-tomatoes" },
      related: [{ id: "p2" }],
    });
  });

  it("defaults related to an empty list when absent", async () => {
    api.apiGet.mockResolvedValue({ product: { id: "p1" } });

    await expect(fetchProduct("fresh-tomatoes")).resolves.toEqual({
      product: { id: "p1" },
      related: [],
    });
  });

  it("rejects malformed payloads as an invalid API response", async () => {
    api.apiGet.mockResolvedValue({});

    await expect(fetchProduct("fresh-tomatoes")).rejects.toMatchObject({
      status: 502,
      code: "INVALID_API_RESPONSE",
    });
  });

  it("propagates 404 errors from the API", async () => {
    api.apiGet.mockRejectedValue(new ApiError(404, "PRODUCT_NOT_FOUND", "Product not found."));

    await expect(fetchProduct("missing")).rejects.toMatchObject({
      status: 404,
      code: "PRODUCT_NOT_FOUND",
    });
  });
});

describe("fetchCategories", () => {
  it("returns the category list and tolerates a malformed body", async () => {
    api.apiGet.mockResolvedValueOnce({ categories: [{ id: "c1" }] });
    await expect(fetchCategories()).resolves.toEqual([{ id: "c1" }]);
    expect(api.apiGet).toHaveBeenCalledWith("/api/categories");

    api.apiGet.mockResolvedValueOnce({});
    await expect(fetchCategories()).resolves.toEqual([]);
  });
});

describe("fetchStores", () => {
  it("serialises store sort and limit options", async () => {
    api.apiGet.mockResolvedValue({ stores: [{ id: "s1" }] });

    await expect(fetchStores({ sort: "popular", limit: 5 })).resolves.toEqual([{ id: "s1" }]);
    expect(api.apiGet).toHaveBeenCalledWith("/api/stores?sort=popular&limit=5");
  });

  it("requests the bare endpoint without options and tolerates malformed bodies", async () => {
    api.apiGet.mockResolvedValueOnce({ stores: [] });
    await expect(fetchStores()).resolves.toEqual([]);
    expect(api.apiGet).toHaveBeenCalledWith("/api/stores");

    api.apiGet.mockResolvedValueOnce({ stores: null });
    await expect(fetchStores()).resolves.toEqual([]);
  });
});

describe("fetchStore", () => {
  it("returns a single store and encodes the slug", async () => {
    api.apiGet.mockResolvedValue({ store: { id: "s1", slug: "shonali-bazar" } });

    await expect(fetchStore("shonali-bazar")).resolves.toEqual({
      id: "s1",
      slug: "shonali-bazar",
    });
    expect(api.apiGet).toHaveBeenCalledWith("/api/stores/shonali-bazar");
  });

  it("rejects malformed payloads as an invalid API response", async () => {
    api.apiGet.mockResolvedValue({});

    await expect(fetchStore("shonali-bazar")).rejects.toMatchObject({
      status: 502,
      code: "INVALID_API_RESPONSE",
    });
  });
});

describe("getServerSession", () => {
  const user: SessionUser = {
    id: "user-1",
    name: "Ayesha Rahman",
    email: "ayesha@example.com",
    role: "customer",
    status: "active",
    provider: "local",
    photoUrl: null,
    phone: null,
    createdAt: "2026-01-10T08:00:00.000Z",
  };

  it("returns null without calling the API when no cookies are present", async () => {
    headers.cookies.mockResolvedValue(cookieStore(""));

    await expect(getServerSession()).resolves.toBeNull();
    expect(api.apiGet).not.toHaveBeenCalled();
  });

  it("forwards incoming cookies to /api/auth/me and returns the user", async () => {
    headers.cookies.mockResolvedValue(cookieStore("nb_access_token=abc"));
    api.apiGet.mockResolvedValue({ user });

    await expect(getServerSession()).resolves.toEqual(user);
    expect(api.apiGet).toHaveBeenCalledWith("/api/auth/me", {
      cookieHeader: "nb_access_token=abc",
    });
  });

  it("treats a 401 from the API as signed out", async () => {
    headers.cookies.mockResolvedValue(cookieStore("nb_access_token=stale"));
    api.apiGet.mockRejectedValue(new ApiError(401, "UNAUTHENTICATED", "Authentication is required."));

    await expect(getServerSession()).resolves.toBeNull();
  });

  it("returns null when the API response has no user", async () => {
    headers.cookies.mockResolvedValue(cookieStore("nb_access_token=abc"));
    api.apiGet.mockResolvedValue({});

    await expect(getServerSession()).resolves.toBeNull();
  });

  it("rethrows non-401 failures so callers can show an outage state", async () => {
    headers.cookies.mockResolvedValue(cookieStore("nb_access_token=abc"));
    api.apiGet.mockRejectedValue(new ApiError(503, "API_UNAVAILABLE", "Down"));

    await expect(getServerSession()).rejects.toMatchObject({
      status: 503,
      code: "API_UNAVAILABLE",
    });
  });
});
