import { afterEach, describe, expect, it, vi } from "vitest";

import { fetchPaymentStatus, retryPaymentRequest } from "@/features/payments/payment-api";
import { makeOrder, makePayment } from "../../fixtures/phase5";
import { errorEnvelope, okEnvelope, requestBody, stubFetch } from "../../helpers/fetch";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("fetchPaymentStatus", () => {
  it("GETs the encoded payment status path and returns payment plus orders", async () => {
    const payment = makePayment({ paymentNumber: "PAY/2026 01" });
    const orders = [makeOrder()];
    const fetchMock = stubFetch((url) => {
      if (url === "/api/payments/PAY%2F2026%2001/status") {
        return okEnvelope({ payment, orders });
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    await expect(fetchPaymentStatus("PAY/2026 01")).resolves.toEqual({ payment, orders });
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/payments/PAY%2F2026%2001/status",
      expect.objectContaining({ method: "GET", credentials: "include" }),
    );
  });

  it("defaults missing or non-array orders to an empty list", async () => {
    const payment = makePayment();
    stubFetch(() => okEnvelope({ payment }));
    await expect(fetchPaymentStatus("PAY-1")).resolves.toEqual({ payment, orders: [] });

    stubFetch(() => okEnvelope({ payment, orders: { not: "an array" } }));
    await expect(fetchPaymentStatus("PAY-1")).resolves.toEqual({ payment, orders: [] });
  });

  it("throws INVALID_API_RESPONSE when the payment payload is missing", async () => {
    stubFetch(() => okEnvelope({ orders: [makeOrder()] }));

    await expect(fetchPaymentStatus("PAY-1")).rejects.toMatchObject({
      status: 502,
      code: "INVALID_API_RESPONSE",
      message: "The payment service returned an unexpected response.",
    });
  });

  it("propagates server error envelopes such as payment not found", async () => {
    stubFetch(() => errorEnvelope(404, "PAYMENT_NOT_FOUND", "Payment not found."));

    await expect(fetchPaymentStatus("PAY-1")).rejects.toMatchObject({
      status: 404,
      code: "PAYMENT_NOT_FOUND",
    });
  });
});

describe("retryPaymentRequest", () => {
  it("POSTs the payment number to /api/payments/init", async () => {
    const payment = makePayment({ method: "sslcommerz", provider: "sslcommerz" });
    const paymentUrl = "https://sandbox.sslcommerz.com/pay/session-1";
    const fetchMock = stubFetch((url, init) => {
      if (url === "/api/payments/init" && init.method === "POST") {
        return okEnvelope({ payment, paymentUrl });
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    await expect(retryPaymentRequest("PAY-1")).resolves.toEqual({ payment, paymentUrl });
    const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(requestBody(init)).toEqual({ paymentNumber: "PAY-1" });
  });

  it("rejects a response without a payment or a non-empty paymentUrl", async () => {
    const payment = makePayment();
    stubFetch(() => okEnvelope({ paymentUrl: "https://gateway.test/pay" }));
    await expect(retryPaymentRequest("PAY-1")).rejects.toMatchObject({
      status: 502,
      code: "INVALID_API_RESPONSE",
    });

    stubFetch(() => okEnvelope({ payment }));
    await expect(retryPaymentRequest("PAY-1")).rejects.toMatchObject({
      status: 502,
      code: "INVALID_API_RESPONSE",
    });

    stubFetch(() => okEnvelope({ payment, paymentUrl: "" }));
    await expect(retryPaymentRequest("PAY-1")).rejects.toMatchObject({
      status: 502,
      code: "INVALID_API_RESPONSE",
    });

    stubFetch(() => okEnvelope({ payment, paymentUrl: 42 }));
    await expect(retryPaymentRequest("PAY-1")).rejects.toMatchObject({
      status: 502,
      code: "INVALID_API_RESPONSE",
    });
  });

  it("propagates server retry errors", async () => {
    stubFetch(() => errorEnvelope(503, "PAYMENT_NOT_CONFIGURED", "Not configured."));

    await expect(retryPaymentRequest("PAY-1")).rejects.toMatchObject({
      status: 503,
      code: "PAYMENT_NOT_CONFIGURED",
    });
  });
});
