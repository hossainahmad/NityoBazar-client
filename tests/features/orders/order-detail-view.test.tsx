import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { OrderDetailView } from "@/features/orders/components/order-detail-view";
import { formatBDT, formatDateTime } from "@/lib/format";
import type { PublicOrder } from "@/types/orders";
import type { PaymentStatus, PublicPayment } from "@/types/payments";
import {
  makeOrder,
  makePayment,
  makePaymentWithStatus,
  makeUser,
} from "../../fixtures/phase5";
import {
  errorEnvelope,
  okEnvelope,
  requestBody,
  stubFetch,
  type FakeResponse,
} from "../../helpers/fetch";
import { createTestQueryClient, renderWithProviders } from "../../helpers/render";

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

const customer = makeUser();
const originalLocation = window.location;
let assignMock: ReturnType<typeof vi.fn>;

function detailResponse(order: PublicOrder, payment: PublicPayment | null) {
  return okEnvelope({ order, payment });
}

function detailHandler(order: PublicOrder, payment: PublicPayment | null, extra?: (url: string, init: RequestInit & { method: string }) => FakeResponse | undefined) {
  return (url: string, init: RequestInit & { method: string }) => {
    const custom = extra?.(url, init);
    if (custom) return custom;
    if (url === `/api/orders/${encodeURIComponent(order.id)}` && init.method === "GET") {
      return detailResponse(order, payment);
    }
    return errorEnvelope(404, "NOT_FOUND", `Unexpected ${init.method} ${url}`);
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  assignMock = vi.fn();
  Object.defineProperty(window, "location", {
    configurable: true,
    writable: true,
    value: { ...originalLocation, assign: assignMock },
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  Object.defineProperty(window, "location", {
    configurable: true,
    writable: true,
    value: originalLocation,
  });
});

describe("OrderDetailView", () => {
  it("shows a loading skeleton while order details load", () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise(() => {})),
    );
    renderWithProviders(<OrderDetailView orderId="order-1" />, { user: customer });

    expect(document.querySelector('[aria-label="Loading order details"]')).not.toBeNull();
  });

  it("shows an order-not-found panel", async () => {
    stubFetch(() => errorEnvelope(404, "ORDER_NOT_FOUND", "Order not found."));
    renderWithProviders(<OrderDetailView orderId="order-404" />, { user: customer });

    expect(
      await screen.findByRole("heading", { name: "We couldn't find that order." }),
    ).toBeInTheDocument();
    expect(screen.getByText("Order not found")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "View my orders" })).toHaveAttribute(
      "href",
      "/dashboard/orders",
    );
    expect(screen.getByRole("link", { name: "Continue shopping" })).toHaveAttribute(
      "href",
      "/shop",
    );
  });

  it("directs expired sessions to login preserving the order path", async () => {
    stubFetch(() => errorEnvelope(401, "UNAUTHENTICATED", "Authentication required."));
    renderWithProviders(<OrderDetailView orderId="order-1" />, { user: customer });

    expect(
      await screen.findByRole("heading", { name: "Please sign in to view this order." }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Log in" })).toHaveAttribute(
      "href",
      "/login?next=%2Fdashboard%2Forders%2Forder-1",
    );
  });

  it("shows a generic error with a working retry and back link", async () => {
    const user = userEvent.setup();
    let calls = 0;
    const queryClient = createTestQueryClient();
    queryClient.setDefaultOptions({
      queries: { retryDelay: 0, staleTime: 0, gcTime: 0 },
      mutations: { retry: false },
    });
    stubFetch((url) => {
      if (url === "/api/orders/order-1") {
        calls += 1;
        if (calls <= 2) {
          return errorEnvelope(500, "INTERNAL_ERROR", "The order database is down.");
        }
        return detailResponse(makeOrder(), makePayment());
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });
    renderWithProviders(<OrderDetailView orderId="order-1" />, {
      user: customer,
      queryClient,
    });

    expect(
      await screen.findByRole("heading", { name: "We couldn't load this order." }),
    ).toBeInTheDocument();
    expect(screen.getByText("The order database is down.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to orders" })).toHaveAttribute(
      "href",
      "/dashboard/orders",
    );

    await user.click(screen.getByRole("button", { name: "Try again" }));

    expect(
      await screen.findByRole("heading", { name: "NB-20261228-0001" }),
    ).toBeInTheDocument();
    expect(calls).toBe(3);
  });

  it("renders the full order detail with items, address, timeline and COD payment", async () => {
    const order = makeOrder({
      statusHistory: [
        {
          status: "pending",
          at: "2026-12-28T09:00:00.000Z",
          by: "user-1",
          note: "Order placed",
        },
        {
          status: "confirmed",
          at: "2026-12-28T09:10:00.000Z",
          by: "manager-1",
          note: "Store accepted the order",
        },
      ],
      status: "confirmed",
      paymentStatus: "paid",
      discountTotal: 1600,
    });
    const payment = makePayment({ status: "pending" });
    stubFetch(detailHandler(order, payment));
    renderWithProviders(<OrderDetailView orderId="order-1" />, { user: customer });

    expect(
      await screen.findByRole("heading", { name: "NB-20261228-0001" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to orders" })).toHaveAttribute(
      "href",
      "/dashboard/orders",
    );
    expect(
      screen.getByText(`Placed ${formatDateTime(order.createdAt)} · Cash on delivery`),
    ).toBeInTheDocument();

    const header = screen.getByRole("heading", { name: "NB-20261228-0001" }).closest("header") as HTMLElement;
    expect(within(header).getByText("Confirmed")).toBeInTheDocument();
    expect(within(header).getByText("Paid")).toBeInTheDocument();
    // Only pending orders can be cancelled.
    expect(screen.queryByRole("button", { name: "Cancel order" })).not.toBeInTheDocument();

    expect(
      within(screen.getByRole("heading", { name: "Shonali Bazar" })).getByRole("link", {
        name: "Shonali Bazar",
      }),
    ).toHaveAttribute("href", "/stores/shonali-bazar");
    expect(screen.getByText("House 12, Road 5, Dhanmondi, Dhaka")).toBeInTheDocument();
    expect(screen.getByText("+880 1711-000103")).toBeInTheDocument();
    expect(screen.getByText("1 item")).toBeInTheDocument();

    const itemRow = screen.getByText("Fresh Tomatoes").closest("li") as HTMLElement;
    const itemScope = within(itemRow);
    expect(itemScope.getByText("2 × ৳52 · 1 kg")).toBeInTheDocument();
    expect(itemScope.getByText("Regular price")).toBeInTheDocument();
    expect(itemScope.getByText(formatBDT(6000))).toBeInTheDocument();
    expect(itemScope.getByText(formatBDT(10400))).toBeInTheDocument();

    const itemsSection = screen
      .getByRole("heading", { name: "Shonali Bazar" })
      .closest("section") as HTMLElement;
    const totals = within(itemsSection);
    expect(totals.getByText("Subtotal").nextElementSibling).toHaveTextContent("৳120");
    expect(totals.getByText("Discounts").nextElementSibling).toHaveTextContent("-৳16");
    expect(totals.getByText("Delivery").nextElementSibling).toHaveTextContent("৳60");
    expect(totals.getByText("Order total").nextElementSibling).toHaveTextContent("৳164");

    expect(screen.getByRole("heading", { name: "Delivery address" })).toBeInTheDocument();
    expect(screen.getByText("Ayesha Rahman")).toBeInTheDocument();
    expect(screen.getByText("+8801711000000")).toBeInTheDocument();
    expect(screen.getByText("House 12, Road 5, Dhanmondi")).toBeInTheDocument();
    expect(screen.getByText("Call before arriving")).toBeInTheDocument();
    expect(screen.getByText("Delivery note:")).toBeInTheDocument();

    const timeline = within(
      screen.getByRole("heading", { name: "Order timeline" }).closest("section") as HTMLElement,
    );
    expect(timeline.getByText("Pending")).toBeInTheDocument();
    expect(timeline.getByText("Confirmed")).toBeInTheDocument();
    expect(timeline.getByText("Current")).toBeInTheDocument();
    expect(timeline.getByText("Order placed")).toBeInTheDocument();
    expect(timeline.getByText("Store accepted the order")).toBeInTheDocument();
    expect(timeline.getByText(formatDateTime(order.statusHistory[1]!.at))).toBeInTheDocument();

    const paymentSection = within(
      screen.getByRole("heading", { name: "Payment" }).closest("section") as HTMLElement,
    );
    expect(paymentSection.getAllByText("Cash on delivery").length).toBeGreaterThanOrEqual(1);
    expect(paymentSection.getByText("Paid")).toBeInTheDocument();
    expect(paymentSection.getByText("Pending")).toBeInTheDocument();
    expect(paymentSection.getByText("PAY-20261228-0001")).toBeInTheDocument();
    expect(paymentSection.getByText("৳164")).toBeInTheDocument();
    expect(
      paymentSection.getByText(
        "Pay ৳164 in cash to the rider when your order arrives. The payment record stays pending until then.",
      ),
    ).toBeInTheDocument();
    expect(paymentSection.queryByRole("button", { name: "Complete payment" })).not.toBeInTheDocument();
    expect(paymentSection.queryByRole("link", { name: "View payment status" })).not.toBeInTheDocument();
  });

  it("shows the cancellation note on a cancelled order and hides cancel actions", async () => {
    const cancelled = makeOrder({
      status: "cancelled",
      cancelledBy: "user-1",
      cancelReason: "Changed my mind",
      statusHistory: [
        { status: "pending", at: "2026-12-28T09:00:00.000Z", by: "user-1", note: null },
        { status: "cancelled", at: "2026-12-28T09:20:00.000Z", by: "user-1", note: null },
      ],
    });
    stubFetch(detailHandler(cancelled, null));
    const { unmount } = renderWithProviders(<OrderDetailView orderId="order-1" />, {
      user: customer,
    });

    expect(await screen.findByText("Cancelled by you. Reason: Changed my mind")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Cancel order" })).not.toBeInTheDocument();
    expect(screen.getByText("No payment record is attached to this order.")).toBeInTheDocument();
    unmount();

    const systemCancelled = makeOrder({
      status: "cancelled",
      cancelledBy: null,
      cancelReason: null,
      statusHistory: [
        { status: "cancelled", at: "2026-12-28T09:20:00.000Z", by: "system", note: null },
      ],
    });
    stubFetch(detailHandler(systemCancelled, null));
    renderWithProviders(<OrderDetailView orderId="order-1" />, { user: customer });
    expect(await screen.findByText("This order was cancelled.")).toBeInTheDocument();
  });

  it("renders just-placed copy for cash on delivery orders", async () => {
    stubFetch(detailHandler(makeOrder({ paymentMethod: "cod", paymentStatus: "unpaid" }), makePayment()));
    renderWithProviders(<OrderDetailView orderId="order-1" justPlaced />, { user: customer });

    const alert = await screen.findByRole("status");
    expect(within(alert).getByText("Order placed successfully!")).toBeInTheDocument();
    expect(
      within(alert).getByText(
        "Your order is placed. Pay ৳164 in cash when your delivery arrives.",
      ),
    ).toBeInTheDocument();
  });

  const onlinePlacedCases: Array<
    [label: string, orderPaymentStatus: PublicOrder["paymentStatus"], paymentStatus: PaymentStatus, copy: string]
  > = [
    [
      "pending",
      "unpaid",
      "pending",
      "Your order is reserved. Complete your online payment using the payment section below to confirm it.",
    ],
    [
      "paid",
      "paid",
      "paid",
      "Your online payment is confirmed and your order is being prepared.",
    ],
    [
      "failed",
      "failed",
      "failed",
      "Your order was recorded, but the online payment failed. Follow the payment section below or cancel the order.",
    ],
  ];

  it.each(onlinePlacedCases)(
    "renders just-placed copy for %s online payments",
    async (_label, orderPaymentStatus, paymentStatus, copy) => {
      const order = makeOrder({
        paymentMethod: "sslcommerz",
        paymentStatus: orderPaymentStatus,
      });
      const payment = makePaymentWithStatus(paymentStatus, {
        method: "sslcommerz",
        provider: "sslcommerz",
      });
      stubFetch(detailHandler(order, payment));
      renderWithProviders(<OrderDetailView orderId="order-1" justPlaced />, { user: customer });

      const alert = await screen.findByRole("status");
      expect(within(alert).getByText("Order placed successfully!")).toBeInTheDocument();
      expect(within(alert).getByText(copy)).toBeInTheDocument();
    },
  );

  it("shows a payment status link for non-pending online payments", async () => {
    const order = makeOrder({ paymentMethod: "sslcommerz", paymentStatus: "paid" });
    const payment = makePaymentWithStatus("paid", {
      method: "sslcommerz",
      provider: "sslcommerz",
    });
    stubFetch(detailHandler(order, payment));
    const { unmount } = renderWithProviders(<OrderDetailView orderId="order-1" />, {
      user: customer,
    });

    expect(
      await screen.findByRole("link", { name: "View payment status" }),
    ).toHaveAttribute("href", "/checkout/payment/success?payment=PAY-20261228-0001");
    expect(screen.getByText("Paid at")).toBeInTheDocument();
    expect(screen.getByText(formatDateTime(payment.paidAt as string))).toBeInTheDocument();
    unmount();

    const failedOrder = makeOrder({ paymentMethod: "sslcommerz", paymentStatus: "failed" });
    const failedPayment = makePaymentWithStatus("failed", {
      method: "sslcommerz",
      provider: "sslcommerz",
      failureReason: "Declined",
    });
    stubFetch(detailHandler(failedOrder, failedPayment));
    renderWithProviders(<OrderDetailView orderId="order-1" />, { user: customer });
    expect(
      await screen.findByRole("link", { name: "View payment status" }),
    ).toHaveAttribute("href", "/checkout/payment/fail?payment=PAY-20261228-0001");
    expect(screen.queryByText("Declined")).not.toBeInTheDocument();
  });

  it("links cancelled payments to the cancel outcome", async () => {
    const order = makeOrder({ paymentMethod: "sslcommerz", paymentStatus: "failed" });
    const payment = makePaymentWithStatus("cancelled", {
      method: "sslcommerz",
      provider: "sslcommerz",
    });
    stubFetch(detailHandler(order, payment));
    renderWithProviders(<OrderDetailView orderId="order-1" />, { user: customer });

    expect(
      await screen.findByRole("link", { name: "View payment status" }),
    ).toHaveAttribute("href", "/checkout/payment/cancel?payment=PAY-20261228-0001");
  });

  it("retries a pending online payment from the order detail", async () => {
    const user = userEvent.setup();
    const order = makeOrder({ paymentMethod: "sslcommerz", paymentStatus: "unpaid" });
    const payment = makePaymentWithStatus("pending", {
      method: "sslcommerz",
      provider: "sslcommerz",
    });
    const paymentUrl = "https://sandbox.sslcommerz.com/pay/session-2";
    const fetchMock = stubFetch(
      detailHandler(order, payment, (url, init) => {
        if (url === "/api/payments/init" && init.method === "POST") {
          return okEnvelope({ payment, paymentUrl });
        }
        return undefined;
      }),
    );
    renderWithProviders(<OrderDetailView orderId="order-1" />, { user: customer });

    const button = await screen.findByRole("button", { name: "Complete payment" });
    expect(
      screen.getByText(
        "You'll be redirected to SSLCommerz. Your order is confirmed only after the server verifies the payment.",
      ),
    ).toBeInTheDocument();

    await user.click(button);

    await waitFor(() => {
      expect(assignMock).toHaveBeenCalledWith(paymentUrl);
    });
    const initCall = fetchMock.mock.calls.find(([url]) => url === "/api/payments/init");
    expect(requestBody(initCall![1] as RequestInit)).toEqual({
      paymentNumber: payment.paymentNumber,
    });
  });

  it("warns when online payment is not configured during retry and refreshes when not retryable", async () => {
    const user = userEvent.setup();
    const order = makeOrder({ paymentMethod: "sslcommerz", paymentStatus: "unpaid" });
    const payment = makePaymentWithStatus("pending", {
      method: "sslcommerz",
      provider: "sslcommerz",
    });
    let failure = "configured" as "configured" | "not-retryable";
    let detailCalls = 0;
    stubFetch(
      detailHandler(order, payment, (url, init) => {
        if (url === "/api/payments/init" && init.method === "POST") {
          if (failure === "configured") {
            return errorEnvelope(503, "PAYMENT_NOT_CONFIGURED", "SSLCommerz not configured.");
          }
          return errorEnvelope(409, "PAYMENT_NOT_RETRYABLE", "Not retryable.");
        }
        if (url === "/api/orders/order-1" && init.method === "GET") {
          detailCalls += 1;
        }
        return undefined;
      }),
    );
    renderWithProviders(<OrderDetailView orderId="order-1" />, { user: customer });

    const button = await screen.findByRole("button", { name: "Complete payment" });
    await user.click(button);

    const warning = await screen.findByRole("status");
    expect(warning).toHaveTextContent(
      "Online payments aren't configured on this server yet. Choose cash on delivery.",
    );
    expect(assignMock).not.toHaveBeenCalled();

    failure = "not-retryable";
    await user.click(button);
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("This payment can no longer be retried.");
    await waitFor(() => {
      expect(detailCalls).toBeGreaterThanOrEqual(2);
    });
  });

  it("cancels a pending order from the detail page and updates the view", async () => {
    const user = userEvent.setup();
    const initialOrder = makeOrder({ paymentMethod: "sslcommerz", paymentStatus: "unpaid" });
    const payment = makePaymentWithStatus("pending", {
      method: "sslcommerz",
      provider: "sslcommerz",
    });
    const cancelledOrder = makeOrder({
      ...initialOrder,
      status: "cancelled",
      cancelledBy: "user-1",
      cancelReason: "Found better price",
      statusHistory: [
        ...initialOrder.statusHistory,
        {
          status: "cancelled",
          at: "2026-12-28T09:30:00.000Z",
          by: "user-1",
          note: null,
        },
      ],
    });
    let cancelled = false;
    const fetchMock = stubFetch(
      detailHandler(initialOrder, payment, (url, init) => {
        if (url === "/api/orders/order-1/cancel" && init.method === "POST") {
          cancelled = true;
          return okEnvelope({
            orders: [cancelledOrder],
            payment: makePaymentWithStatus("cancelled", {
              method: "sslcommerz",
              provider: "sslcommerz",
            }),
          });
        }
        if (url === "/api/orders/order-1" && init.method === "GET" && cancelled) {
          return detailResponse(cancelledOrder, payment);
        }
        return undefined;
      }),
    );
    renderWithProviders(<OrderDetailView orderId="order-1" />, { user: customer });

    await user.click(await screen.findByRole("button", { name: "Cancel order" }));
    const panel = screen.getByRole("group", { name: "Cancel order NB-20261228-0001" });
    expect(
      within(panel).getByText(
        "Any pending online payment for this checkout is cancelled together with the order.",
      ),
    ).toBeInTheDocument();

    await user.type(within(panel).getByLabelText(/Reason for cancellation/), "Found better price");
    await user.click(within(panel).getByRole("button", { name: "Yes, cancel order" }));

    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith("Order NB-20261228-0001 cancelled.");
    });
    const postCall = fetchMock.mock.calls.find(
      ([url, init]) => url === "/api/orders/order-1/cancel" && init?.method === "POST",
    );
    expect(requestBody(postCall![1] as RequestInit)).toEqual({ reason: "Found better price" });

    expect(
      await screen.findByText("Cancelled by you. Reason: Found better price"),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Cancel order" })).not.toBeInTheDocument();
    expect(
      screen.queryByRole("group", { name: "Cancel order NB-20261228-0001" }),
    ).not.toBeInTheDocument();
  });

  it("shows the COD checkout scope note in the cancel panel", async () => {
    const user = userEvent.setup();
    stubFetch(detailHandler(makeOrder(), makePayment()));
    renderWithProviders(<OrderDetailView orderId="order-1" />, { user: customer });

    await user.click(await screen.findByRole("button", { name: "Cancel order" }));
    expect(
      screen.getByText(
        "If your checkout included orders from other stores, those are cancelled together too.",
      ),
    ).toBeInTheDocument();
  });
});
