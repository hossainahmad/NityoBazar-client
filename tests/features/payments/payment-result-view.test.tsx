import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { PaymentResultView } from "@/features/payments/components/payment-result-view";
import { formatBDT, formatDateTime } from "@/lib/format";
import type { PaymentStatus } from "@/types/payments";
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
} from "../../helpers/fetch";
import { renderWithProviders } from "../../helpers/render";

const customer = makeUser();
const originalLocation = window.location;
let assignMock: ReturnType<typeof vi.fn>;

function statusResponse(status: PaymentStatus, overrides: Parameters<typeof makePayment>[0] = {}) {
  const method = overrides.method ?? "sslcommerz";
  return {
    payment: makePaymentWithStatus(status, {
      method,
      provider: method === "sslcommerz" ? "sslcommerz" : "cod",
      ...overrides,
    }),
    orders: [makeOrder({ paymentMethod: method })],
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

describe("PaymentResultView", () => {
  it("shows the missing-reference panel without making a request", () => {
    const fetchMock = stubFetch(() => errorEnvelope(500, "UNEXPECTED", "Should not be called"));
    renderWithProviders(<PaymentResultView outcome="success" paymentNumber={null} />, {
      user: customer,
    });

    expect(
      screen.getByRole("heading", { name: "No payment reference was provided." }),
    ).toBeInTheDocument();
    expect(screen.getByText("Payment status")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "View my orders" })).toHaveAttribute(
      "href",
      "/dashboard/orders",
    );
    expect(screen.getByRole("link", { name: "Continue shopping" })).toHaveAttribute(
      "href",
      "/shop",
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("shows a loading placeholder while the status request is in flight", () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise(() => {})),
    );
    renderWithProviders(<PaymentResultView outcome="success" paymentNumber="PAY-1" />, {
      user: customer,
    });

    expect(document.querySelector('[aria-label="Checking payment status"]')).not.toBeNull();
  });

  it("shows a not-found panel for PAYMENT_NOT_FOUND", async () => {
    stubFetch(() => errorEnvelope(404, "PAYMENT_NOT_FOUND", "Payment not found."));
    renderWithProviders(<PaymentResultView outcome="fail" paymentNumber="PAY-404" />, {
      user: customer,
    });

    expect(
      await screen.findByRole("heading", { name: "We couldn't find that payment." }),
    ).toBeInTheDocument();
    expect(screen.getByText("Payment not found")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "View my orders" })).toHaveAttribute(
      "href",
      "/dashboard/orders",
    );
    expect(screen.getByRole("link", { name: "Go to dashboard" })).toHaveAttribute(
      "href",
      "/dashboard",
    );
  });

  it("links expired sessions back to login preserving the result page", async () => {
    stubFetch(() => errorEnvelope(401, "UNAUTHENTICATED", "Authentication required."));
    renderWithProviders(<PaymentResultView outcome="fail" paymentNumber="PAY 1" />, {
      user: customer,
    });

    expect(
      await screen.findByRole("heading", { name: "Please sign in to view this payment." }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Log in" })).toHaveAttribute(
      "href",
      "/login?next=%2Fcheckout%2Fpayment%2Ffail%3Fpayment%3DPAY%25201",
    );
  });

  it("shows a generic error with a working retry", async () => {
    const user = userEvent.setup();
    let calls = 0;
    stubFetch((url) => {
      if (url === "/api/payments/PAY-1/status") {
        calls += 1;
        if (calls === 1) {
          return errorEnvelope(503, "SERVICE_UNAVAILABLE", "Payment service is warming up.");
        }
        return okEnvelope(statusResponse("paid"));
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });
    renderWithProviders(<PaymentResultView outcome="success" paymentNumber="PAY-1" />, {
      user: customer,
    });

    expect(
      await screen.findByRole("heading", { name: "We couldn't check your payment status." }),
    ).toBeInTheDocument();
    expect(screen.getByText("Payment service is warming up.")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Check again" }));

    expect(
      await screen.findByRole("heading", { name: "Payment confirmed" }),
    ).toBeInTheDocument();
    expect(calls).toBe(2);
  });

  it("keeps a pending online payment actionable and shows the authoritative server status", async () => {
    const payment = makePaymentWithStatus("pending", {
      method: "sslcommerz",
      provider: "sslcommerz",
    });
    stubFetch(() => okEnvelope({ payment, orders: [makeOrder()] }));
    renderWithProviders(<PaymentResultView outcome="fail" paymentNumber="PAY-1" />, {
      user: customer,
    });

    expect(
      await screen.findByRole("heading", { name: "Confirming your payment" }),
    ).toBeInTheDocument();
    expect(screen.getAllByText("Payment pending").length).toBeGreaterThan(0);
    expect(
      screen.getByText(
        "Your browser returned from the payment page, but the server makes the final decision. Only the verified gateway status below is authoritative.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("Refreshing automatically…")).toBeInTheDocument();

    const details = screen.getByText("Payment number").closest("dl") as HTMLElement;
    const scope = within(details);
    expect(scope.getByText(payment.paymentNumber)).toBeInTheDocument();
    expect(scope.getByText(formatBDT(payment.amount))).toBeInTheDocument();
    expect(scope.getByText("Online payment (SSLCommerz)")).toBeInTheDocument();
    expect(scope.getByText("Pending")).toBeInTheDocument();
    expect(scope.queryByText("Paid at")).not.toBeInTheDocument();

    expect(screen.getByRole("button", { name: "Continue to payment" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Check status now" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Track your orders" })).toHaveAttribute(
      "href",
      "/dashboard/orders",
    );

    const ordersSection = within(
      screen.getByRole("heading", { name: "Orders in this payment" }).closest("section") as HTMLElement,
    );
    expect(ordersSection.getByText("NB-20261228-0001")).toBeInTheDocument();
    expect(
      ordersSection.getByText(`Shonali Bazar · ${formatBDT(16400)}`),
    ).toBeInTheDocument();
    expect(ordersSection.getByRole("link", { name: "View order" })).toHaveAttribute(
      "href",
      "/dashboard/orders/order-1",
    );
  });

  it("labels browser-return context as cancellation for the cancel outcome and omits it on success", async () => {
    stubFetch(() => okEnvelope(statusResponse("pending")));
    const { unmount } = renderWithProviders(
      <PaymentResultView outcome="cancel" paymentNumber="PAY-1" />,
      { user: customer },
    );
    expect(
      await screen.findByText(/Your browser returned from the cancellation page/),
    ).toBeInTheDocument();
    unmount();

    stubFetch(() => okEnvelope(statusResponse("pending")));
    renderWithProviders(<PaymentResultView outcome="success" paymentNumber="PAY-1" />, {
      user: customer,
    });
    expect(
      await screen.findByRole("heading", { name: "Confirming your payment" }),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Your browser returned from/)).not.toBeInTheDocument();
  });

  const statusCases: Array<[PaymentStatus, string, string]> = [
    ["paid", "Payment confirmed", "Payment complete"],
    ["refunded", "Payment refunded", "Payment update"],
    ["failed", "Payment failed", "Payment update"],
    ["cancelled", "Payment cancelled", "Payment update"],
  ];

  it.each(statusCases)(
    "renders the %s status details and actions",
    async (status, headline, eyebrow) => {
    const paidAt = status === "paid" ? "2026-12-28T09:05:00.000Z" : null;
    const payment = makePaymentWithStatus(status, {
      method: "sslcommerz",
      provider: "sslcommerz",
      paidAt,
      failureReason:
        status === "failed" || status === "cancelled" ? "Gateway declined the attempt." : null,
    });
    stubFetch(() => okEnvelope({ payment, orders: [] }));
    renderWithProviders(<PaymentResultView outcome="success" paymentNumber="PAY-1" />, {
      user: customer,
    });

    expect(await screen.findByRole("heading", { name: headline })).toBeInTheDocument();
    expect(screen.getByText(eyebrow)).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Orders in this payment" })).not.toBeInTheDocument();

    if (status === "paid") {
      expect(screen.getByText("Paid at")).toBeInTheDocument();
      expect(screen.getByText(formatDateTime(paidAt as string))).toBeInTheDocument();
    }

    if (status === "failed" || status === "cancelled") {
      expect(screen.getByText("Gateway note")).toBeInTheDocument();
      expect(screen.getByText("Gateway declined the attempt.")).toBeInTheDocument();
      expect(screen.getByRole("link", { name: "Return to cart" })).toHaveAttribute(
        "href",
        "/cart",
      );
      expect(screen.getByRole("link", { name: "View my orders" })).toHaveAttribute(
        "href",
        "/dashboard/orders",
      );
      expect(screen.queryByRole("link", { name: "View order" })).not.toBeInTheDocument();
    } else {
      expect(screen.getByRole("link", { name: "All orders" })).toHaveAttribute(
        "href",
        "/dashboard/orders",
      );
      expect(screen.queryByRole("link", { name: "View order" })).not.toBeInTheDocument();
      expect(screen.queryByRole("link", { name: "Return to cart" })).not.toBeInTheDocument();
    }
  },
  );

  it("shows a View order action on paid payments when the order is present", async () => {
    stubFetch(() => okEnvelope(statusResponse("paid")));
    renderWithProviders(<PaymentResultView outcome="success" paymentNumber="PAY-1" />, {
      user: customer,
    });

    expect(await screen.findByRole("heading", { name: "Payment confirmed" })).toBeInTheDocument();
    const viewOrderLinks = screen.getAllByRole("link", { name: "View order" });
    expect(viewOrderLinks[0]).toHaveAttribute("href", "/dashboard/orders/order-1");
    expect(screen.getByRole("link", { name: "All orders" })).toHaveAttribute(
      "href",
      "/dashboard/orders",
    );
    expect(screen.queryByRole("button", { name: "Continue to payment" })).not.toBeInTheDocument();
  });

  it("retries a pending payment and redirects to the gateway", async () => {
    const user = userEvent.setup();
    const paymentUrl = "https://sandbox.sslcommerz.com/pay/session-1";
    const fetchMock = stubFetch((url, init) => {
      if (url === "/api/payments/PAY-1/status" && init.method === "GET") {
        return okEnvelope(statusResponse("pending"));
      }
      if (url === "/api/payments/init" && init.method === "POST") {
        return okEnvelope({
          payment: makePaymentWithStatus("pending"),
          paymentUrl,
        });
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });
    renderWithProviders(<PaymentResultView outcome="fail" paymentNumber="PAY-1" />, {
      user: customer,
    });

    await user.click(
      await screen.findByRole("button", { name: "Continue to payment" }),
    );

    await waitFor(() => {
      expect(assignMock).toHaveBeenCalledWith(paymentUrl);
    });
    const initCall = fetchMock.mock.calls.find(([url]) => url === "/api/payments/init");
    expect(initCall).toBeDefined();
    expect(requestBody(initCall![1] as RequestInit)).toEqual({ paymentNumber: "PAY-1" });
  });

  it("warns when online payment is not configured during retry", async () => {
    const user = userEvent.setup();
    stubFetch((url, init) => {
      if (url === "/api/payments/PAY-1/status" && init.method === "GET") {
        return okEnvelope(statusResponse("pending"));
      }
      return errorEnvelope(503, "PAYMENT_NOT_CONFIGURED", "SSLCommerz not configured.");
    });
    renderWithProviders(<PaymentResultView outcome="fail" paymentNumber="PAY-1" />, {
      user: customer,
    });

    await user.click(
      await screen.findByRole("button", { name: "Continue to payment" }),
    );

    const alert = await screen.findByRole("status");
    expect(alert).toHaveTextContent(
      "Online payments aren't configured on this server yet. Choose cash on delivery.",
    );
    expect(assignMock).not.toHaveBeenCalled();
  });

  it("shows a not-retryable error and refreshes the status", async () => {
    const user = userEvent.setup();
    let statusCalls = 0;
    stubFetch((url, init) => {
      if (url === "/api/payments/PAY-1/status" && init.method === "GET") {
        statusCalls += 1;
        return okEnvelope(statusResponse("pending"));
      }
      if (url === "/api/payments/init" && init.method === "POST") {
        return errorEnvelope(409, "PAYMENT_NOT_RETRYABLE", "Not retryable.");
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });
    renderWithProviders(<PaymentResultView outcome="fail" paymentNumber="PAY-1" />, {
      user: customer,
    });

    await user.click(
      await screen.findByRole("button", { name: "Continue to payment" }),
    );

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("This payment can no longer be retried.");
    expect(alert).toHaveTextContent(
      "Check the latest status below before trying another payment.",
    );
    await waitFor(() => {
      expect(statusCalls).toBeGreaterThanOrEqual(2);
    });
    expect(assignMock).not.toHaveBeenCalled();
  });

  it("refreshes the payment status with Check status now", async () => {
    const user = userEvent.setup();
    let calls = 0;
    stubFetch((url) => {
      if (url === "/api/payments/PAY-1/status") {
        calls += 1;
        return okEnvelope(statusResponse(calls === 1 ? "pending" : "paid"));
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });
    renderWithProviders(<PaymentResultView outcome="success" paymentNumber="PAY-1" />, {
      user: customer,
    });

    await screen.findByRole("heading", { name: "Confirming your payment" });
    await user.click(screen.getByRole("button", { name: "Check status now" }));

    expect(
      await screen.findByRole("heading", { name: "Payment confirmed" }),
    ).toBeInTheDocument();
    expect(calls).toBe(2);
  });

  it("renders order links using the order id path", async () => {
    const orders = [
      makeOrder({ id: "order/a", orderNumber: "NB-1", total: 10000 }),
      makeOrder({ id: "order-2", orderNumber: "NB-2", total: 25000 }),
    ];
    stubFetch(() =>
      okEnvelope({
        payment: makePayment({ status: "paid", paidAt: "2026-12-28T09:05:00.000Z" }),
        orders,
      }),
    );
    renderWithProviders(<PaymentResultView outcome="success" paymentNumber="PAY-1" />, {
      user: customer,
    });

    expect(await screen.findByRole("heading", { name: "Payment confirmed" })).toBeInTheDocument();
    const links = screen.getAllByRole("link", { name: "View order" });
    expect(links.map((link) => link.getAttribute("href"))).toEqual([
      "/dashboard/orders/order%2Fa",
      "/dashboard/orders/order%2Fa",
      "/dashboard/orders/order-2",
    ]);
    expect(screen.getByText("NB-2")).toBeInTheDocument();
  });
});
