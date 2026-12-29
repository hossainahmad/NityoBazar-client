import { afterEach, describe, expect, it, vi } from "vitest";

import {
  addCartItemRequest,
  clearCartRequest,
  fetchCart,
  removeCartItemRequest,
  updateCartItemRequest,
} from "@/features/cart/cart-api";
import { makeCart } from "../../fixtures/phase5";
import { errorEnvelope, okEnvelope, requestBody, stubFetch } from "../../helpers/fetch";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("cart-api", () => {
  it("fetches the cart from GET /api/cart", async () => {
    const cart = makeCart();
    const fetchMock = stubFetch((url) => {
      if (url === "/api/cart") return okEnvelope({ cart });
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    await expect(fetchCart()).resolves.toEqual(cart);
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/cart",
      expect.objectContaining({ method: "GET", credentials: "include" }),
    );
  });

  it("POSTs new items with productId and quantity", async () => {
    const cart = makeCart();
    const fetchMock = stubFetch((url, init) => {
      if (url === "/api/cart/items" && init.method === "POST") return okEnvelope({ cart });
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    await expect(addCartItemRequest("product-1", 3)).resolves.toEqual(cart);
    const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(requestBody(init)).toEqual({ productId: "product-1", quantity: 3 });
  });

  it("defaults the added quantity to 1", async () => {
    const cart = makeCart();
    const fetchMock = stubFetch(() => okEnvelope({ cart }));

    await addCartItemRequest("product-1");
    const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(requestBody(init)).toEqual({ productId: "product-1", quantity: 1 });
  });

  it("PATCHes item quantities with an encoded product id", async () => {
    const cart = makeCart();
    const fetchMock = stubFetch((url, init) => {
      if (url === "/api/cart/items/product%2F1" && init.method === "PATCH") {
        return okEnvelope({ cart });
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    await expect(updateCartItemRequest("product/1", 4)).resolves.toEqual(cart);
    const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(requestBody(init)).toEqual({ quantity: 4 });
  });

  it("DELETEs a single item by encoded product id", async () => {
    const cart = makeCart();
    const fetchMock = stubFetch((url, init) => {
      if (url === "/api/cart/items/product%2F1" && init.method === "DELETE") {
        return okEnvelope({ cart });
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    await expect(removeCartItemRequest("product/1")).resolves.toEqual(cart);
    const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(init.body).toBeUndefined();
  });

  it("DELETEs the whole cart", async () => {
    const cart = makeCart();
    const fetchMock = stubFetch((url, init) => {
      if (url === "/api/cart" && init.method === "DELETE") return okEnvelope({ cart });
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    await expect(clearCartRequest()).resolves.toEqual(cart);
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/cart",
      expect.objectContaining({ method: "DELETE" }),
    );
  });

  it("throws INVALID_API_RESPONSE when the cart payload is missing", async () => {
    stubFetch(() => okEnvelope({}));

    await expect(fetchCart()).rejects.toMatchObject({
      status: 502,
      code: "INVALID_API_RESPONSE",
      message: "The cart service returned an unexpected response.",
    });
  });

  it("propagates server error envelopes", async () => {
    stubFetch(() => errorEnvelope(409, "CART_QUANTITY_LIMIT", "Limit is 99."));

    await expect(updateCartItemRequest("product-1", 100)).rejects.toMatchObject({
      status: 409,
      code: "CART_QUANTITY_LIMIT",
    });
  });
});
