import { ApiError, browserGet, browserSend } from "@/lib/api";
import type { CartResponse, ResolvedCart } from "@/types/cart";

const INVALID_CART_MESSAGE = "The cart service returned an unexpected response.";

function unwrapCart(data: Partial<CartResponse> | null | undefined): ResolvedCart {
  if (!data?.cart) {
    throw new ApiError(502, "INVALID_API_RESPONSE", INVALID_CART_MESSAGE);
  }
  return data.cart;
}

export async function fetchCart(signal?: AbortSignal): Promise<ResolvedCart> {
  const data = await browserGet<CartResponse>("/api/cart", { signal });
  return unwrapCart(data);
}

export async function addCartItemRequest(
  productId: string,
  quantity = 1,
): Promise<ResolvedCart> {
  const data = await browserSend<CartResponse>("/api/cart/items", {
    method: "POST",
    body: { productId, quantity },
  });
  return unwrapCart(data);
}

export async function updateCartItemRequest(
  productId: string,
  quantity: number,
): Promise<ResolvedCart> {
  const data = await browserSend<CartResponse>(
    `/api/cart/items/${encodeURIComponent(productId)}`,
    { method: "PATCH", body: { quantity } },
  );
  return unwrapCart(data);
}

export async function removeCartItemRequest(productId: string): Promise<ResolvedCart> {
  const data = await browserSend<CartResponse>(
    `/api/cart/items/${encodeURIComponent(productId)}`,
    { method: "DELETE" },
  );
  return unwrapCart(data);
}

export async function clearCartRequest(): Promise<ResolvedCart> {
  const data = await browserSend<CartResponse>("/api/cart", { method: "DELETE" });
  return unwrapCart(data);
}
