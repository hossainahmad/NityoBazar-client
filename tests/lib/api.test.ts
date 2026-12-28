import { afterEach, describe, expect, it, vi } from "vitest";

import { API_ORIGIN, ApiError, apiGet, apiGetWithMeta } from "@/lib/api";

type FakeResponse = {
  ok: boolean;
  status: number;
  json: () => Promise<unknown>;
};

function jsonResponse(status: number, body: unknown): FakeResponse {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  };
}

function brokenJsonResponse(status: number): FakeResponse {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => {
      throw new SyntaxError("Unexpected token < in JSON");
    },
  };
}

function mockFetch(response: FakeResponse | Error) {
  const fetchMock = vi.fn(async () => {
    if (response instanceof Error) throw response;
    return response as unknown as Response;
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

async function captureError(promise: Promise<unknown>): Promise<ApiError> {
  try {
    await promise;
  } catch (error) {
    expect(error).toBeInstanceOf(ApiError);
    return error as ApiError;
  }
  throw new Error("Expected the call to reject");
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("apiGet", () => {
  it("requests the API origin with JSON headers and returns the envelope data", async () => {
    const fetchMock = mockFetch(jsonResponse(200, { success: true, data: { products: [1, 2] } }));

    await expect(apiGet("/api/products")).resolves.toEqual({ products: [1, 2] });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(API_ORIGIN).toBe("http://localhost:4000");
    expect(url).toBe("http://localhost:4000/api/products");
    expect(init.method).toBe("GET");
    expect(init.cache).toBe("no-store");
    expect(init.headers).toEqual({ Accept: "application/json" });
  });

  it("forwards the incoming cookie header for server-side session checks", async () => {
    const fetchMock = mockFetch(jsonResponse(200, { success: true, data: { user: null } }));

    await apiGet("/api/auth/me", { cookieHeader: "nb_access_token=abc; theme=light" });

    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(init.headers).toEqual({
      Accept: "application/json",
      Cookie: "nb_access_token=abc; theme=light",
    });
  });

  it("surfaces the failure envelope code, message and details", async () => {
    mockFetch(
      jsonResponse(404, {
        success: false,
        error: {
          code: "PRODUCT_NOT_FOUND",
          message: "Product not found.",
          details: [{ path: "slug", message: "Unknown product" }],
        },
      }),
    );

    const error = await captureError(apiGet("/api/products/missing"));
    expect(error.status).toBe(404);
    expect(error.code).toBe("PRODUCT_NOT_FOUND");
    expect(error.message).toBe("Product not found.");
    expect(error.details).toEqual([{ path: "slug", message: "Unknown product" }]);
  });

  it("falls back to stable codes and messages for sparse failure envelopes", async () => {
    mockFetch(jsonResponse(422, { success: false, error: {} }));
    const sparse = await captureError(apiGet("/api/products"));
    expect(sparse.status).toBe(422);
    expect(sparse.code).toBe("API_ERROR");
    expect(sparse.message).toBe("The request failed with status 422.");

    mockFetch(jsonResponse(500, { message: "boom" }));
    const nonEnvelope = await captureError(apiGet("/api/products"));
    expect(nonEnvelope.status).toBe(500);
    expect(nonEnvelope.code).toBe("API_ERROR");
    expect(nonEnvelope.message).toBe("The request failed with status 500.");
  });

  it("maps network failures to a 503 API_UNAVAILABLE error", async () => {
    mockFetch(new TypeError("fetch failed"));

    const error = await captureError(apiGet("/api/products"));
    expect(error.status).toBe(503);
    expect(error.code).toBe("API_UNAVAILABLE");
    expect(error.message).toBe(
      "We couldn't reach the NityoBazar catalogue right now. Please try again in a moment.",
    );
    expect(error.details).toBe("fetch failed");
  });

  it("maps a non-JSON success response to a 502 INVALID_API_RESPONSE error", async () => {
    mockFetch(brokenJsonResponse(200));

    const error = await captureError(apiGet("/api/products"));
    expect(error.status).toBe(502);
    expect(error.code).toBe("INVALID_API_RESPONSE");
    expect(error.message).toBe("The NityoBazar catalogue returned an unexpected response.");
  });

  it("maps a non-JSON error response to the upstream status", async () => {
    mockFetch(brokenJsonResponse(503));

    const error = await captureError(apiGet("/api/products"));
    expect(error.status).toBe(503);
    expect(error.code).toBe("API_ERROR");
    expect(error.message).toBe("The request failed with status 503.");
  });

  it("rejects success payloads that are not the expected envelope", async () => {
    for (const payload of [
      null,
      [],
      "ok",
      { success: true },
      { success: false, data: {} },
      { data: {} },
    ]) {
      mockFetch(jsonResponse(200, payload));
      const error = await captureError(apiGet("/api/products"));
      expect(error.status).toBe(502);
      expect(error.code).toBe("INVALID_API_RESPONSE");
    }
  });
});

describe("apiGetWithMeta", () => {
  it("returns data together with object metadata", async () => {
    mockFetch(
      jsonResponse(200, {
        success: true,
        data: { products: [] },
        meta: { page: 2, limit: 12, total: 40, totalPages: 4 },
      }),
    );

    await expect(apiGetWithMeta("/api/products?page=2")).resolves.toEqual({
      data: { products: [] },
      meta: { page: 2, limit: 12, total: 40, totalPages: 4 },
    });
  });

  it("normalises missing or non-object metadata to undefined", async () => {
    mockFetch(jsonResponse(200, { success: true, data: { products: [] } }));
    await expect(apiGetWithMeta("/api/products")).resolves.toEqual({
      data: { products: [] },
      meta: undefined,
    });

    mockFetch(jsonResponse(200, { success: true, data: {}, meta: ["nope"] }));
    await expect(apiGetWithMeta("/api/products")).resolves.toEqual({
      data: {},
      meta: undefined,
    });
  });
});
