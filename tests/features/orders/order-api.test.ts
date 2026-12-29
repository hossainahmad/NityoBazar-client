import { afterEach, describe, expect, it, vi } from "vitest";

import {
  cancelOrderRequest,
  fetchOrderDetail,
  fetchOrders,
  fetchOrdersOverview,
  placeOrderRequest,
  previewCheckoutRequest,
} from "@/features/orders/order-api";
import {
  defaultDeliveryAddress,
  makeOrder,
  makeOrderGroup,
  makeOverview,
  makePayment,
} from "../../fixtures/phase5";
import { errorEnvelope, okEnvelope, requestBody, stubFetch } from "../../helpers/fetch";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("fetchOrdersOverview", () => {
  it("GETs /api/orders/overview and unwraps the overview", async () => {
    const overview = makeOverview();
    const fetchMock = stubFetch((url, init) => {
      if (url === "/api/orders/overview" && init.method === "GET") {
        return okEnvelope({ overview });
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    await expect(fetchOrdersOverview()).resolves.toEqual(overview);
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/orders/overview",
      expect.objectContaining({ method: "GET", credentials: "include" }),
    );
  });

  it("throws INVALID_API_RESPONSE when the overview is missing", async () => {
    stubFetch(() => okEnvelope({}));

    await expect(fetchOrdersOverview()).rejects.toMatchObject({
      status: 502,
      code: "INVALID_API_RESPONSE",
      message: "The order service returned an unexpected response.",
    });
  });

  it("propagates server errors", async () => {
    stubFetch(() => errorEnvelope(401, "UNAUTHENTICATED", "Login required."));

    await expect(fetchOrdersOverview()).rejects.toMatchObject({
      status: 401,
      code: "UNAUTHENTICATED",
    });
  });
});

describe("fetchOrders", () => {
  it("GETs the paginated orders URL with query parameters and returns groups and meta", async () => {
    const groups = [makeOrderGroup()];
    const meta = { page: 2, limit: 10, total: 25, totalPages: 3 };
    const fetchMock = stubFetch((url) => {
      if (url === "/api/orders?page=2&limit=10") {
        return okEnvelope({ groups }, { meta });
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    await expect(fetchOrders(2, 10)).resolves.toEqual({ groups, meta });
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("/api/orders?page=2&limit=10");
    expect(init).toMatchObject({ method: "GET", credentials: "include" });
  });

  it("derives fallback meta when the server omits pagination details", async () => {
    const groups = [makeOrderGroup(), makeOrderGroup({ checkoutGroup: "group-2" })];
    stubFetch(() => okEnvelope({ groups }));

    await expect(fetchOrders(3, 10)).resolves.toEqual({
      groups,
      meta: { page: 3, limit: 10, total: 2, totalPages: 1 },
    });
  });

  it("derives totalPages from meta.total when totalPages is omitted", async () => {
    const groups = [makeOrderGroup()];
    stubFetch(() => okEnvelope({ groups }, { meta: { total: 25 } }));

    await expect(fetchOrders(1, 10)).resolves.toEqual({
      groups,
      meta: { page: 1, limit: 10, total: 25, totalPages: 3 },
    });
  });

  it("treats missing or non-array groups as an empty list", async () => {
    stubFetch(() => okEnvelope({}));
    await expect(fetchOrders(1, 10)).resolves.toEqual({
      groups: [],
      meta: { page: 1, limit: 10, total: 0, totalPages: 1 },
    });

    stubFetch(() => okEnvelope({ groups: "not-an-array" }, { meta: { total: 5, totalPages: 2 } }));
    await expect(fetchOrders(1, 10)).resolves.toEqual({
      groups: [],
      meta: { page: 1, limit: 10, total: 5, totalPages: 2 },
    });
  });
});

describe("fetchOrderDetail", () => {
  it("GETs the encoded order path and returns order plus optional payment", async () => {
    const order = makeOrder({ id: "order/a b" });
    const payment = makePayment();
    const fetchMock = stubFetch((url) => {
      if (url === "/api/orders/order%2Fa%20b") {
        return okEnvelope({ order, payment });
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    await expect(fetchOrderDetail("order/a b")).resolves.toEqual({ order, payment });
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/orders/order%2Fa%20b",
      expect.objectContaining({ method: "GET" }),
    );
  });

  it("returns a null payment when none is attached", async () => {
    const order = makeOrder();
    stubFetch(() => okEnvelope({ order }));

    await expect(fetchOrderDetail("order-1")).resolves.toEqual({ order, payment: null });
  });

  it("throws INVALID_API_RESPONSE when the order is missing", async () => {
    stubFetch(() => okEnvelope({ payment: makePayment() }));

    await expect(fetchOrderDetail("order-1")).rejects.toMatchObject({
      status: 502,
      code: "INVALID_API_RESPONSE",
    });
  });
});

describe("cancelOrderRequest", () => {
  it("POSTs a trimmed reason and normalises the response", async () => {
    const cancelled = makeOrder({ status: "cancelled" });
    const payment = makePayment();
    const fetchMock = stubFetch((url, init) => {
      if (url === "/api/orders/order%2F1/cancel" && init.method === "POST") {
        return okEnvelope({ orders: [cancelled], payment });
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    await expect(cancelOrderRequest("order/1", "  Changed my mind  ")).resolves.toEqual({
      orders: [cancelled],
      payment,
    });
    const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(requestBody(init)).toEqual({ reason: "Changed my mind" });
  });

  it("sends an empty object when no usable reason is provided", async () => {
    const fetchMock = stubFetch(() => okEnvelope({ orders: [makeOrder()] }));
    await cancelOrderRequest("order-1");
    expect(requestBody(fetchMock.mock.calls[0]?.[1] as RequestInit)).toEqual({});

    fetchMock.mockClear();
    await cancelOrderRequest("order-1", "   ");
    expect(requestBody(fetchMock.mock.calls[0]?.[1] as RequestInit)).toEqual({});
  });

  it("defaults missing orders and payment safely", async () => {
    stubFetch(() => okEnvelope({}));

    await expect(cancelOrderRequest("order-1")).resolves.toEqual({
      orders: [],
      payment: null,
    });
  });

  it("propagates ORDER_NOT_CANCELLABLE", async () => {
    stubFetch(() => errorEnvelope(409, "ORDER_NOT_CANCELLABLE", "Order is being processed."));

    await expect(cancelOrderRequest("order-1")).rejects.toMatchObject({
      status: 409,
      code: "ORDER_NOT_CANCELLABLE",
    });
  });
});

describe("previewCheckoutRequest", () => {
  it("POSTs mode=preview with the address and payment method", async () => {
    const preview = {
      groups: [],
      summary: {
        itemCount: 0,
        subtotal: 0,
        discountTotal: 0,
        deliveryCharge: 0,
        total: 0,
        unavailableCount: 0,
        deliveryFee: 6000,
        freeDeliveryThreshold: 150000,
      },
      deliveryAddress: defaultDeliveryAddress,
      paymentMethod: "cod" as const,
      paymentOptions: { cod: true as const, sslcommerz: false },
    };
    const fetchMock = stubFetch((url, init) => {
      if (url === "/api/orders" && init.method === "POST") {
        return okEnvelope({ preview });
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    await expect(
      previewCheckoutRequest({
        deliveryAddress: defaultDeliveryAddress,
        paymentMethod: "cod",
      }),
    ).resolves.toEqual(preview);
    const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(requestBody(init)).toEqual({
      mode: "preview",
      deliveryAddress: defaultDeliveryAddress,
      paymentMethod: "cod",
    });
  });

  it("throws INVALID_API_RESPONSE when preview data is missing", async () => {
    stubFetch(() => okEnvelope({}));

    await expect(
      previewCheckoutRequest({
        deliveryAddress: defaultDeliveryAddress,
        paymentMethod: "cod",
      }),
    ).rejects.toMatchObject({ status: 502, code: "INVALID_API_RESPONSE" });
  });
});

describe("placeOrderRequest", () => {
  it("POSTs mode=place and returns orders, payment and paymentUrl", async () => {
    const order = makeOrder();
    const payment = makePayment();
    const fetchMock = stubFetch((url, init) => {
      if (url === "/api/orders" && init.method === "POST") {
        return okEnvelope({
          orders: [order],
          payment,
          paymentUrl: "https://gateway.test/pay/1",
          customer: { id: "user-1" },
        });
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    await expect(
      placeOrderRequest({
        deliveryAddress: defaultDeliveryAddress,
        paymentMethod: "sslcommerz",
      }),
    ).resolves.toEqual({
      orders: [order],
      payment,
      paymentUrl: "https://gateway.test/pay/1",
    });
    const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(requestBody(init)).toEqual({
      mode: "place",
      deliveryAddress: defaultDeliveryAddress,
      paymentMethod: "sslcommerz",
    });
  });

  it("normalises missing, empty or non-string paymentUrl values to null", async () => {
    const order = makeOrder();
    const payment = makePayment();
    stubFetch(() => okEnvelope({ orders: [order], payment }));
    await expect(
      placeOrderRequest({ deliveryAddress: defaultDeliveryAddress, paymentMethod: "cod" }),
    ).resolves.toEqual({ orders: [order], payment, paymentUrl: null });

    stubFetch(() => okEnvelope({ orders: [order], payment, paymentUrl: "" }));
    await expect(
      placeOrderRequest({ deliveryAddress: defaultDeliveryAddress, paymentMethod: "cod" }),
    ).resolves.toMatchObject({ paymentUrl: null });

    stubFetch(() => okEnvelope({ orders: [order], payment, paymentUrl: 123 }));
    await expect(
      placeOrderRequest({ deliveryAddress: defaultDeliveryAddress, paymentMethod: "cod" }),
    ).resolves.toMatchObject({ paymentUrl: null });
  });

  it("throws INVALID_API_RESPONSE when orders or payment are missing", async () => {
    stubFetch(() => okEnvelope({ payment: makePayment() }));
    await expect(
      placeOrderRequest({ deliveryAddress: defaultDeliveryAddress, paymentMethod: "cod" }),
    ).rejects.toMatchObject({ status: 502, code: "INVALID_API_RESPONSE" });

    stubFetch(() => okEnvelope({ orders: [makeOrder()] }));
    await expect(
      placeOrderRequest({ deliveryAddress: defaultDeliveryAddress, paymentMethod: "cod" }),
    ).rejects.toMatchObject({ status: 502, code: "INVALID_API_RESPONSE" });
  });

  it("propagates checkout failures", async () => {
    stubFetch(() => errorEnvelope(502, "PAYMENT_INIT_FAILED", "Gateway init failed."));

    await expect(
      placeOrderRequest({ deliveryAddress: defaultDeliveryAddress, paymentMethod: "sslcommerz" }),
    ).rejects.toMatchObject({ status: 502, code: "PAYMENT_INIT_FAILED" });
  });
});
