import { ApiError, browserGet, browserSend } from "@/lib/api";
import type { PaymentStatusResponse, RetryPaymentResponse } from "@/types/payments";

export async function fetchPaymentStatus(
  paymentNumber: string,
  signal?: AbortSignal,
): Promise<PaymentStatusResponse> {
  const data = await browserGet<{ payment?: PaymentStatusResponse["payment"]; orders?: PaymentStatusResponse["orders"] }>(
    `/api/payments/${encodeURIComponent(paymentNumber)}/status`,
    { signal },
  );
  if (!data?.payment) {
    throw new ApiError(502, "INVALID_API_RESPONSE", "The payment service returned an unexpected response.");
  }
  return {
    payment: data.payment,
    orders: Array.isArray(data.orders) ? data.orders : [],
  };
}

export async function retryPaymentRequest(paymentNumber: string): Promise<RetryPaymentResponse> {
  const data = await browserSend<{ payment?: RetryPaymentResponse["payment"]; paymentUrl?: string }>(
    "/api/payments/init",
    { method: "POST", body: { paymentNumber } },
  );
  if (!data?.payment || typeof data.paymentUrl !== "string" || data.paymentUrl === "") {
    throw new ApiError(502, "INVALID_API_RESPONSE", "The payment service returned an unexpected response.");
  }
  return { payment: data.payment, paymentUrl: data.paymentUrl };
}
