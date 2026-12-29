import { afterEach, describe, expect, it, vi } from "vitest";

import {
  ApiError,
  browserGet,
  browserGetWithMeta,
  browserSend,
  browserUploadImage,
} from "@/lib/api";
import { errorEnvelope, jsonResponse, okEnvelope, requestBody, stubFetch } from "../helpers/fetch";

afterEach(() => {
  vi.unstubAllGlobals();
});

async function captureError(promise: Promise<unknown>): Promise<ApiError> {
  try {
    await promise;
  } catch (error) {
    expect(error).toBeInstanceOf(ApiError);
    return error as ApiError;
  }
  throw new Error("Expected the request to fail");
}

describe("browserGet", () => {
  it("GETs the same-origin path with cookies and returns envelope data", async () => {
    const fetchMock = stubFetch((url) => {
      if (url === "/api/cart") return okEnvelope({ cart: { id: "cart-1" } });
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    await expect(browserGet<{ cart: { id: string } }>("/api/cart")).resolves.toEqual({
      cart: { id: "cart-1" },
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("/api/cart");
    expect(init).toMatchObject({
      method: "GET",
      credentials: "include",
      cache: "no-store",
    });
    expect(init.headers).toMatchObject({ Accept: "application/json" });
    expect(init.headers).not.toHaveProperty("Content-Type");
    expect(init.body).toBeUndefined();
  });

  it("returns only object meta from browserGetWithMeta", async () => {
    stubFetch(() => okEnvelope({ groups: [] }, { meta: { page: 2, total: 5 } }));
    await expect(browserGetWithMeta("/api/orders?page=2")).resolves.toEqual({
      data: { groups: [] },
      meta: { page: 2, total: 5 },
    });

    stubFetch(() => okEnvelope({ groups: [] }, { meta: "not-an-object" }));
    await expect(browserGetWithMeta("/api/orders")).resolves.toEqual({
      data: { groups: [] },
      meta: undefined,
    });
  });
});

describe("browserSend", () => {
  it("serialises JSON bodies with a content type", async () => {
    const fetchMock = stubFetch((url, init) => {
      if (url === "/api/cart/items" && init.method === "POST") {
        return okEnvelope({ cart: { items: [] } });
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    await expect(
      browserSend("/api/cart/items", {
        method: "POST",
        body: { productId: "product-1", quantity: 2 },
      }),
    ).resolves.toEqual({ cart: { items: [] } });

    const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(init.method).toBe("POST");
    expect(init.headers).toMatchObject({
      Accept: "application/json",
      "Content-Type": "application/json",
    });
    expect(requestBody(init)).toEqual({ productId: "product-1", quantity: 2 });
  });

  it("sends DELETE requests without a body", async () => {
    const fetchMock = stubFetch(() => okEnvelope({ cart: { items: [] } }));

    await browserSend("/api/cart/items/product-1", { method: "DELETE" });

    const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(init.method).toBe("DELETE");
    expect(init.body).toBeUndefined();
    expect(init.headers).not.toHaveProperty("Content-Type");
  });
});

describe("browser API error mapping", () => {
  it("maps error envelopes to ApiError with code, details and status", async () => {
    stubFetch(() => errorEnvelope(409, "INSUFFICIENT_STOCK", "Only 2 left.", { available: 2 }));

    const error = await captureError(browserSend("/api/cart/items", { method: "POST", body: {} }));
    expect(error).toMatchObject({
      status: 409,
      code: "INSUFFICIENT_STOCK",
      message: "Only 2 left.",
      details: { available: 2 },
    });
  });

  it("maps network failures to 503 API_UNAVAILABLE", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new TypeError("network down");
      }),
    );

    const error = await captureError(browserGet("/api/cart"));
    expect(error).toMatchObject({ status: 503, code: "API_UNAVAILABLE" });
    expect(error.details).toBe("network down");
  });

  it("rethrows AbortError without wrapping it", async () => {
    const abort = new DOMException("Aborted", "AbortError");
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw abort;
      }),
    );

    await expect(browserGet("/api/cart")).rejects.toBe(abort);
  });

  it("maps non-JSON failures and malformed success envelopes", async () => {
    stubFetch(() =>
      jsonResponse("text", 502, {
        json: async () => {
          throw new SyntaxError("Unexpected token <");
        },
      }),
    );
    const failure = await captureError(browserGet("/api/cart"));
    expect(failure).toMatchObject({ status: 502, code: "API_ERROR" });
    expect(failure.message).toBe("The request failed with status 502.");

    stubFetch(() =>
      jsonResponse("text", 200, {
        json: async () => {
          throw new SyntaxError("Unexpected token <");
        },
      }),
    );
    await expect(browserGet("/api/cart")).rejects.toMatchObject({
      status: 502,
      code: "INVALID_API_RESPONSE",
    });

    stubFetch(() => jsonResponse({ success: false, data: {} }, 200));
    await expect(browserGet("/api/cart")).rejects.toMatchObject({
      status: 502,
      code: "INVALID_API_RESPONSE",
    });
  });
});

describe("browserUploadImage", () => {
  it("uploads multipart FormData with folder and image fields", async () => {
    const fetchMock = stubFetch((url, init) => {
      if (url === "/api/uploads/image" && init.method === "POST") {
        return okEnvelope({ image: { url: "https://cdn.example.com/a.jpg", publicId: "avatars/a" } });
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });
    const file = new File(["image-bytes"], "avatar.png", { type: "image/png" });

    await expect(browserUploadImage(file, "avatars")).resolves.toEqual({
      url: "https://cdn.example.com/a.jpg",
      publicId: "avatars/a",
    });

    const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(init.body).toBeInstanceOf(FormData);
    expect(init.headers).not.toHaveProperty("Content-Type");
    const formData = init.body as FormData;
    expect(formData.get("folder")).toBe("avatars");
    expect(formData.get("image")).toBeInstanceOf(File);
    expect((formData.get("image") as File).name).toBe("avatar.png");
  });

  it("surfaces the UPLOAD_NOT_CONFIGURED error", async () => {
    stubFetch(() => errorEnvelope(503, "UPLOAD_NOT_CONFIGURED", "Uploads not configured"));
    const file = new File(["image-bytes"], "avatar.png", { type: "image/png" });

    await expect(browserUploadImage(file)).rejects.toMatchObject({
      status: 503,
      code: "UPLOAD_NOT_CONFIGURED",
    });
  });
});
