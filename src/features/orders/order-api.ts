import { ApiError, browserGet, browserGetWithMeta, browserSend } from "@/lib/api";
import type {
  CancelOrderResponse,
  CheckoutPreview,
  CustomerOrderDetailResponse,
  CustomerOrderGroup,
  CustomerOrderListMeta,
  CustomerOrderListResponse,
  CustomerOrderOverview,
  DeliveryAddressInput,
  PaymentMethod,
  PlaceOrderResult,
} from "@/types/orders";

function ensureArray<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

export async function fetchOrdersOverview(signal?: AbortSignal): Promise<CustomerOrderOverview> {
  const data = await browserGet<{ overview?: CustomerOrderOverview }>("/api/orders/overview", {
    signal,
  });
  if (!data?.overview) {
    throw new ApiError(502, "INVALID_API_RESPONSE", "The order service returned an unexpected response.");
  }
  return data.overview;
}

export async function fetchOrders(
  page: number,
  limit: number,
  signal?: AbortSignal,
): Promise<{ groups: CustomerOrderGroup[]; meta: CustomerOrderListMeta }> {
  const query = new URLSearchParams({ page: String(page), limit: String(limit) });
  const { data, meta } = await browserGetWithMeta<{ groups?: CustomerOrderGroup[] }>(
    `/api/orders?${query.toString()}`,
    { signal },
  );
  const groups = ensureArray<CustomerOrderGroup>(data?.groups);
  const metaRecord = meta ?? {};
  const metaPage = typeof metaRecord.page === "number" ? metaRecord.page : page;
  const metaLimit = typeof metaRecord.limit === "number" ? metaRecord.limit : limit;
  const total = typeof metaRecord.total === "number" ? metaRecord.total : groups.length;
  const totalPages =
    typeof metaRecord.totalPages === "number"
      ? metaRecord.totalPages
      : metaLimit > 0
        ? Math.max(1, Math.ceil(total / metaLimit))
        : 0;

  return {
    groups,
    meta: { page: metaPage, limit: metaLimit, total, totalPages },
  };
}

export async function fetchOrderDetail(
  orderId: string,
  signal?: AbortSignal,
): Promise<CustomerOrderDetailResponse> {
  const data = await browserGet<{ order?: CustomerOrderDetailResponse["order"]; payment?: CustomerOrderDetailResponse["payment"] }>(
    `/api/orders/${encodeURIComponent(orderId)}`,
    { signal },
  );
  if (!data?.order) {
    throw new ApiError(502, "INVALID_API_RESPONSE", "The order service returned an unexpected response.");
  }
  return { order: data.order, payment: data.payment ?? null };
}

export async function cancelOrderRequest(
  orderId: string,
  reason?: string,
): Promise<CancelOrderResponse> {
  const body = reason && reason.trim() !== "" ? { reason: reason.trim() } : {};
  const data = await browserSend<{ orders?: CancelOrderResponse["orders"]; payment?: CancelOrderResponse["payment"] }>(
    `/api/orders/${encodeURIComponent(orderId)}/cancel`,
    { method: "POST", body },
  );
  return {
    orders: ensureArray<CancelOrderResponse["orders"][number]>(data?.orders),
    payment: data?.payment ?? null,
  };
}

export type CheckoutRequestInput = {
  deliveryAddress: DeliveryAddressInput;
  paymentMethod: PaymentMethod;
};

export async function previewCheckoutRequest(input: CheckoutRequestInput): Promise<CheckoutPreview> {
  const data = await browserSend<{ preview?: CheckoutPreview }>("/api/orders", {
    method: "POST",
    body: { mode: "preview", ...input },
  });
  if (!data?.preview) {
    throw new ApiError(502, "INVALID_API_RESPONSE", "The checkout service returned an unexpected response.");
  }
  return data.preview;
}

export async function placeOrderRequest(input: CheckoutRequestInput): Promise<PlaceOrderResult> {
  const data = await browserSend<Partial<PlaceOrderResult> & { customer?: unknown }>("/api/orders", {
    method: "POST",
    body: { mode: "place", ...input },
  });
  if (!data || !Array.isArray(data.orders) || !data.payment) {
    throw new ApiError(502, "INVALID_API_RESPONSE", "The checkout service returned an unexpected response.");
  }
  return {
    orders: data.orders,
    payment: data.payment,
    paymentUrl: typeof data.paymentUrl === "string" && data.paymentUrl !== "" ? data.paymentUrl : null,
  };
}

export type { CustomerOrderListResponse };
