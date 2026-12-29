import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ManagerOrderDetail } from "@/features/manager/components/manager-order-detail";
import { formatBDT } from "@/lib/format";
import { makeManagerOrder, makeManagerOrderCustomer, makeManagerUser } from "../../fixtures/manager";
import { makeOrderItem } from "../../fixtures/phase5";
import {
  errorEnvelope,
  okEnvelope,
  requestBody,
  stubFetch,
  type FakeResponse,
} from "../../helpers/fetch";
import { renderWithProviders } from "../../helpers/render";

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/manager/orders/order-1",
}));

const manager = makeManagerUser();

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function detailHandler(options: {
  order?: ReturnType<typeof makeManagerOrder>;
  onGet?: () => FakeResponse;
  onPatch?: (body: unknown) => FakeResponse;
} = {}) {
  return stubFetch((url, init) => {
    if (url === "/api/manager/orders/order-1" && init.method === "GET") {
      return options.onGet?.() ?? okEnvelope({ order: options.order ?? makeManagerOrder() });
    }
    if (url === "/api/manager/orders/order-1/status" && init.method === "PATCH") {
      return (
        options.onPatch?.(requestBody(init)) ??
        okEnvelope({ order: makeManagerOrder({ status: "confirmed" }) })
      );
    }
    return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
  });
}

function statusSection() {
  return screen
    .getByRole("heading", { name: "Update order status" })
    .closest("section") as HTMLElement;
}

describe("ManagerOrderDetail", () => {
  it("shows a loading skeleton while the order loads", () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise(() => {})),
    );
    renderWithProviders(<ManagerOrderDetail orderId="order-1" />, { user: manager });

    expect(document.querySelector('[aria-label="Loading order details"]')).not.toBeNull();
    expect(screen.getByRole("link", { name: "Back to orders" })).toHaveAttribute(
      "href",
      "/manager/orders",
    );
  });

  it("directs expired sessions to login preserving the order path", async () => {
    detailHandler({
      onGet: () => errorEnvelope(401, "UNAUTHENTICATED", "Authentication required."),
    });
    renderWithProviders(<ManagerOrderDetail orderId="order-1" />, { user: manager });

    expect(
      await screen.findByRole("heading", { name: "Please sign in to view this order." }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Log in" })).toHaveAttribute(
      "href",
      "/login?next=%2Fmanager%2Forders%2Forder-1",
    );
  });

  it("explains when the order is missing or belongs to another store", async () => {
    detailHandler({
      onGet: () => errorEnvelope(404, "ORDER_NOT_FOUND", "Order not found for this store."),
    });
    renderWithProviders(<ManagerOrderDetail orderId="order-1" />, { user: manager });

    expect(
      await screen.findByRole("heading", { name: "We couldn't find that order." }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to orders" })).toHaveAttribute(
      "href",
      "/manager/orders",
    );
  });

  it("shows a retryable order load error", async () => {
    const user = userEvent.setup();
    let calls = 0;
    detailHandler({
      onGet: () => {
        calls += 1;
        if (calls === 1) {
          return errorEnvelope(500, "INTERNAL_ERROR", "Order database is down.");
        }
        return okEnvelope({ order: makeManagerOrder() });
      },
    });
    renderWithProviders(<ManagerOrderDetail orderId="order-1" />, { user: manager });

    expect(
      await screen.findByRole("heading", { name: "We couldn't load this order." }),
    ).toBeInTheDocument();
    expect(screen.getByText("Order database is down.")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Try again" }));

    expect(
      await screen.findByRole("heading", { name: "NB-20261228-0001" }),
    ).toBeInTheDocument();
    expect(calls).toBe(2);
  });

  it("renders pending COD order details, customer, delivery, items, totals, payment and timeline", async () => {
    const order = makeManagerOrder({
      status: "pending",
      paymentMethod: "cod",
      paymentStatus: "unpaid",
      discountTotal: 1600,
      deliveryCharge: 6000,
      subtotal: 12000,
      total: 16400,
      items: [
        makeOrderItem(),
        makeOrderItem({
          productId: "product-2",
          name: "Organic Honey",
          unit: "500 g",
          regularPrice: 85000,
          unitPrice: 85000,
          quantity: 1,
          lineTotal: 85000,
          image: "",
        }),
      ],
      customer: makeManagerOrderCustomer({ phone: null }),
      statusHistory: [
        {
          status: "pending",
          at: "2026-12-28T09:00:00.000Z",
          by: "user-1",
          note: "Order placed",
        },
      ],
    });
    detailHandler({ order });

    renderWithProviders(<ManagerOrderDetail orderId="order-1" />, { user: manager });

    expect(
      await screen.findByRole("heading", { name: "NB-20261228-0001" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Placed .* · Cash on delivery/)).toBeInTheDocument();
    expect(screen.getAllByText("Pending").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("Unpaid").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("Store: Shonali Bazar")).toBeInTheDocument();

    const customerSection = screen
      .getByRole("heading", { name: "Customer & delivery" })
      .closest("section") as HTMLElement;
    const customerScope = within(customerSection);
    expect(customerScope.getAllByText("Ayesha Rahman").length).toBeGreaterThanOrEqual(1);
    expect(customerScope.getByText("ayesha@example.com")).toBeInTheDocument();
    expect(customerScope.getByText("House 12, Road 5, Dhanmondi, Dhaka")).toBeInTheDocument();
    expect(customerScope.getByText("Delivery note:")).toBeInTheDocument();
    expect(customerScope.getByText("Call before arriving")).toBeInTheDocument();

    const itemsSection = screen
      .getByRole("heading", { name: "Items" })
      .closest("section") as HTMLElement;
    const itemsScope = within(itemsSection);
    expect(itemsScope.getByText("2 items")).toBeInTheDocument();
    expect(itemsScope.getByText("Fresh Tomatoes")).toBeInTheDocument();
    expect(itemsScope.getByText("2 × ৳52 · 1 kg")).toBeInTheDocument();
    expect(itemsScope.getByText("Organic Honey")).toBeInTheDocument();
    expect(itemsScope.getByText("1 × ৳850 · 500 g")).toBeInTheDocument();
    expect(itemsScope.getByText("Subtotal").nextElementSibling).toHaveTextContent(
      formatBDT(12000),
    );
    expect(itemsScope.getByText("Discounts").nextElementSibling).toHaveTextContent(
      `-${formatBDT(1600)}`,
    );
    expect(itemsScope.getByText("Delivery").nextElementSibling).toHaveTextContent(
      formatBDT(6000),
    );
    expect(itemsScope.getByText("Order total").nextElementSibling).toHaveTextContent(
      formatBDT(16400),
    );

    const paymentSection = screen
      .getByRole("heading", { name: "Payment" })
      .closest("section") as HTMLElement;
    const paymentScope = within(paymentSection);
    expect(paymentScope.getByText("Cash on delivery")).toBeInTheDocument();
    expect(paymentScope.getByText("Unpaid")).toBeInTheDocument();
    expect(paymentScope.getByText(`Collect ${formatBDT(16400)} in cash when the order is delivered.`)).toBeInTheDocument();

    const timelineSection = screen
      .getByRole("heading", { name: "Order timeline" })
      .closest("section") as HTMLElement;
    const timelineScope = within(timelineSection);
    expect(timelineScope.getByText("Pending")).toBeInTheDocument();
    expect(timelineScope.getByText("Current")).toBeInTheDocument();
    expect(timelineScope.getByText("Order placed")).toBeInTheDocument();

    const statusScope = within(statusSection());
    expect(statusScope.getByLabelText(/Status note/)).toHaveValue("");
    expect(statusScope.getByRole("button", { name: "Confirm order" })).toBeEnabled();
    expect(statusScope.getByRole("button", { name: "Cancel order" })).toBeEnabled();
  });

  it.each([
    {
      status: "pending" as const,
      buttons: ["Confirm order", "Cancel order"],
      terminal: false,
    },
    {
      status: "confirmed" as const,
      buttons: ["Start processing", "Cancel order"],
      terminal: false,
    },
    {
      status: "processing" as const,
      buttons: ["Mark ready for delivery"],
      terminal: false,
    },
    {
      status: "ready_for_delivery" as const,
      buttons: ["Mark out for delivery"],
      terminal: false,
    },
    {
      status: "out_for_delivery" as const,
      buttons: ["Mark as delivered"],
      terminal: false,
    },
    {
      status: "delivered" as const,
      buttons: [],
      terminal: true,
    },
    {
      status: "cancelled" as const,
      buttons: [],
      terminal: true,
    },
  ])("offers the allowed actions for a $status order", async ({ status, buttons, terminal }) => {
    detailHandler({ order: makeManagerOrder({ status }) });
    renderWithProviders(<ManagerOrderDetail orderId="order-1" />, { user: manager });

    expect(
      await screen.findByRole("heading", { name: "NB-20261228-0001" }),
    ).toBeInTheDocument();
    const scope = within(statusSection());

    if (terminal) {
      expect(scope.queryByRole("group", { name: "Status actions" })).not.toBeInTheDocument();
      expect(scope.getByText(`This order is ${status}. No further status changes are available.`)).toBeInTheDocument();
    } else {
      const actionButtons = within(scope.getByRole("group", { name: "Status actions" }));
      const renderedButtons = actionButtons
        .getAllByRole("button")
        .map((button) => button.textContent?.trim());
      expect(renderedButtons).toEqual(buttons);
    }
  });

  it("sends a status transition without a note, updates the view and toasts", async () => {
    const user = userEvent.setup();
    const patchBodies: unknown[] = [];
    let currentOrder = makeManagerOrder({ status: "pending" });
    detailHandler({
      onGet: () => okEnvelope({ order: currentOrder }),
      onPatch: (body) => {
        patchBodies.push(body);
        currentOrder = makeManagerOrder({ status: "confirmed" });
        return okEnvelope({ order: currentOrder });
      },
    });
    renderWithProviders(<ManagerOrderDetail orderId="order-1" />, { user: manager });

    await screen.findByRole("heading", { name: "NB-20261228-0001" });
    await user.click(within(statusSection()).getByRole("button", { name: "Confirm order" }));

    await waitFor(() => {
      expect(patchBodies).toEqual([{ status: "confirmed" }]);
    });
    expect(await screen.findByText("Order marked as confirmed.")).toBeInTheDocument();
    expect(toast.success).toHaveBeenCalledWith("Order marked as confirmed.");
    expect(within(statusSection()).getByRole("button", { name: "Start processing" })).toBeInTheDocument();
  });

  it("trims and sends an optional status note and clears it after success", async () => {
    const user = userEvent.setup();
    const patchBodies: unknown[] = [];
    let currentOrder = makeManagerOrder({ status: "processing" });
    detailHandler({
      onGet: () => okEnvelope({ order: currentOrder }),
      onPatch: (body) => {
        patchBodies.push(body);
        currentOrder = makeManagerOrder({ status: "ready_for_delivery" });
        return okEnvelope({ order: currentOrder });
      },
    });
    renderWithProviders(<ManagerOrderDetail orderId="order-1" />, { user: manager });

    await screen.findByRole("heading", { name: "NB-20261228-0001" });
    const note = within(statusSection()).getByLabelText(/Status note/);
    await user.type(note, "  Packed and ready at the counter.  ");
    expect(screen.getByText("36/300")).toBeInTheDocument();
    await user.click(
      within(statusSection()).getByRole("button", { name: "Mark ready for delivery" }),
    );

    await waitFor(() => {
      expect(patchBodies).toEqual([
        { status: "ready_for_delivery", note: "Packed and ready at the counter." },
      ]);
    });
    expect(
      await screen.findByText("Order marked as ready for delivery."),
    ).toBeInTheDocument();
    expect(toast.success).toHaveBeenCalledWith("Order marked as ready for delivery.");
    expect(note).toHaveValue("");
  });

  it("asks for confirmation before cancelling, can keep the order, and cancels on confirm", async () => {
    const user = userEvent.setup();
    const patchBodies: unknown[] = [];
    let currentOrder = makeManagerOrder({ status: "confirmed" });
    detailHandler({
      onGet: () => okEnvelope({ order: currentOrder }),
      onPatch: (body) => {
        patchBodies.push(body);
        currentOrder = makeManagerOrder({
          status: "cancelled",
          cancelledBy: "manager-1",
          cancelReason: "Customer requested cancellation.",
          statusHistory: [
            {
              status: "pending",
              at: "2026-12-28T09:00:00.000Z",
              by: "user-1",
              note: "Order placed",
            },
            {
              status: "cancelled",
              at: "2026-12-28T09:30:00.000Z",
              by: "manager-1",
              note: "Cancelled by store manager.",
            },
          ],
        });
        return okEnvelope({ order: currentOrder });
      },
    });
    renderWithProviders(<ManagerOrderDetail orderId="order-1" />, { user: manager });

    await screen.findByRole("heading", { name: "NB-20261228-0001" });
    const scope = within(statusSection());

    await user.click(scope.getByRole("button", { name: "Cancel order" }));
    const confirmGroup = scope.getByRole("group", { name: "Confirm cancellation" });
    expect(within(confirmGroup).getByText("Cancel order NB-20261228-0001?")).toBeInTheDocument();
    expect(
      within(confirmGroup).getByText(/Cancelling returns this order's items to your store stock/),
    ).toBeInTheDocument();

    await user.click(within(confirmGroup).getByRole("button", { name: "Keep order" }));
    expect(scope.queryByRole("group", { name: "Confirm cancellation" })).not.toBeInTheDocument();
    expect(patchBodies).toHaveLength(0);

    await user.click(scope.getByRole("button", { name: "Cancel order" }));
    await user.click(
      within(scope.getByRole("group", { name: "Confirm cancellation" })).getByRole("button", {
        name: "Yes, cancel order",
      }),
    );

    await waitFor(() => {
      expect(patchBodies).toEqual([{ status: "cancelled" }]);
    });
    expect(await screen.findByText("Order cancelled.")).toBeInTheDocument();
    expect(toast.success).toHaveBeenCalledWith("Order cancelled.");
    expect(within(statusSection()).getByText("This order is cancelled. No further status changes are available.")).toBeInTheDocument();
    expect(screen.getByText(/Cancelled by the store manager\./)).toBeInTheDocument();
  });

  it("explains online payment outcomes inside the cancellation confirmation", async () => {
    const user = userEvent.setup();
    detailHandler({
      order: makeManagerOrder({
        status: "pending",
        paymentMethod: "sslcommerz",
        paymentStatus: "paid",
      }),
    });
    const { unmount } = renderWithProviders(<ManagerOrderDetail orderId="order-1" />, {
      user: manager,
    });

    await screen.findByRole("heading", { name: "NB-20261228-0001" });
    await user.click(within(statusSection()).getByRole("button", { name: "Cancel order" }));
    expect(
      screen.getByText(
        /The online payment was received and will be marked refund pending for reconciliation\./,
      ),
    ).toBeInTheDocument();
    unmount();

    detailHandler({
      order: makeManagerOrder({
        status: "pending",
        paymentMethod: "sslcommerz",
        paymentStatus: "unpaid",
      }),
    });
    renderWithProviders(<ManagerOrderDetail orderId="order-1" />, { user: manager });

    await screen.findByRole("heading", { name: "NB-20261228-0001" });
    await user.click(within(statusSection()).getByRole("button", { name: "Cancel order" }));
    expect(
      screen.getByText(/Any pending online payment for this order is cancelled\./),
    ).toBeInTheDocument();
  });

  it("explains stale transitions, refetches the order and shows the latest status", async () => {
    const user = userEvent.setup();
    let detailCalls = 0;
    detailHandler({
      onGet: () => {
        detailCalls += 1;
        return okEnvelope({
          order: makeManagerOrder({
            status: detailCalls === 1 ? "pending" : "confirmed",
          }),
        });
      },
      onPatch: () =>
        errorEnvelope(
          409,
          "INVALID_ORDER_STATUS_TRANSITION",
          "Cannot move order from confirmed to confirmed.",
          { from: "confirmed", to: "confirmed", allowedNext: ["processing", "cancelled"] },
        ),
    });
    renderWithProviders(<ManagerOrderDetail orderId="order-1" />, { user: manager });

    await screen.findByRole("heading", { name: "NB-20261228-0001" });
    await user.click(within(statusSection()).getByRole("button", { name: "Confirm order" }));

    expect(
      await screen.findByText(
        "This order status change isn't allowed. Refresh the page to see the latest status.",
      ),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(detailCalls).toBe(2);
    });
    expect(
      within(statusSection()).getByRole("button", { name: "Start processing" }),
    ).toBeInTheDocument();
    expect(toast.success).not.toHaveBeenCalled();
  });

  it("explains concurrent status changes and refetches the order", async () => {
    const user = userEvent.setup();
    let detailCalls = 0;
    detailHandler({
      onGet: () => {
        detailCalls += 1;
        return okEnvelope({
          order: makeManagerOrder({
            status: detailCalls === 1 ? "processing" : "cancelled",
          }),
        });
      },
      onPatch: () =>
        errorEnvelope(409, "ORDER_STATUS_CHANGED", "Order status changed concurrently."),
    });
    renderWithProviders(<ManagerOrderDetail orderId="order-1" />, { user: manager });

    await screen.findByRole("heading", { name: "NB-20261228-0001" });
    await user.click(
      within(statusSection()).getByRole("button", { name: "Mark ready for delivery" }),
    );

    expect(
      await screen.findByText(
        "The order status changed while you were updating it. Refresh and try again.",
      ),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(detailCalls).toBe(2);
    });
    expect(
      within(statusSection()).getByText(
        "This order is cancelled. No further status changes are available.",
      ),
    ).toBeInTheDocument();
  });

  it("shows a generic error when a transition fails for another reason", async () => {
    const user = userEvent.setup();
    detailHandler({
      order: makeManagerOrder({ status: "pending" }),
      onPatch: () => errorEnvelope(500, "INTERNAL_ERROR", "Order write failed."),
    });
    renderWithProviders(<ManagerOrderDetail orderId="order-1" />, { user: manager });

    await screen.findByRole("heading", { name: "NB-20261228-0001" });
    await user.click(within(statusSection()).getByRole("button", { name: "Confirm order" }));

    expect(await screen.findByText("Order write failed.")).toBeInTheDocument();
    expect(
      within(statusSection()).getByRole("button", { name: "Confirm order" }),
    ).toBeInTheDocument();
    expect(toast.success).not.toHaveBeenCalled();
  });

  it("shows COD payment hints for paid and out-for-delivery orders", async () => {
    detailHandler({
      order: makeManagerOrder({
        status: "delivered",
        paymentMethod: "cod",
        paymentStatus: "paid",
      }),
    });
    const { unmount } = renderWithProviders(<ManagerOrderDetail orderId="order-1" />, {
      user: manager,
    });

    expect(
      await screen.findByText("Cash payment collected for this order."),
    ).toBeInTheDocument();
    unmount();

    detailHandler({
      order: makeManagerOrder({
        status: "out_for_delivery",
        paymentMethod: "cod",
        paymentStatus: "unpaid",
        total: 16400,
      }),
    });
    renderWithProviders(<ManagerOrderDetail orderId="order-1" />, { user: manager });

    expect(
      await screen.findByText(
        `Collect ${formatBDT(16400)} in cash on delivery. Marking the order delivered settles the COD payment on the server.`,
      ),
    ).toBeInTheDocument();
  });

  it("shows online payment hints for refund pending, unpaid and failed payments", async () => {
    const cases: Array<{ paymentStatus: "refund_pending" | "unpaid" | "failed"; text: string }> = [
      {
        paymentStatus: "refund_pending",
        text: "This order was paid online and cancelled. The payment is marked refund pending for reconciliation by NityoBazar support.",
      },
      {
        paymentStatus: "unpaid",
        text: "Online payment hasn't been completed yet. Payment status is confirmed by the server after SSLCommerz verification.",
      },
      {
        paymentStatus: "failed",
        text: "The customer's online payment attempt failed.",
      },
    ];

    for (const [index, { paymentStatus, text }] of cases.entries()) {
      detailHandler({
        order: makeManagerOrder({
          status: paymentStatus === "refund_pending" ? "cancelled" : "pending",
          paymentMethod: "sslcommerz",
          paymentStatus,
        }),
      });
      const { unmount } = renderWithProviders(<ManagerOrderDetail orderId="order-1" />, {
        user: manager,
      });
      expect(await screen.findByText(text)).toBeInTheDocument();
      if (index < cases.length - 1) unmount();
    }
  });

  it("hides discounts and labels free delivery", async () => {
    detailHandler({
      order: makeManagerOrder({
        subtotal: 12000,
        discountTotal: 0,
        deliveryCharge: 0,
        total: 12000,
      }),
    });
    renderWithProviders(<ManagerOrderDetail orderId="order-1" />, { user: manager });

    const itemsSection = (await screen.findByRole("heading", { name: "Items" })).closest(
      "section",
    ) as HTMLElement;
    const scope = within(itemsSection);
    expect(scope.queryByText("Discounts")).not.toBeInTheDocument();
    expect(scope.getByText("Delivery").nextElementSibling).toHaveTextContent("Free");
    expect(scope.getByText("Order total").nextElementSibling).toHaveTextContent(
      formatBDT(12000),
    );
  });

  it("distinguishes manager and non-manager cancellations without a reason", async () => {
    detailHandler({
      order: makeManagerOrder({
        status: "cancelled",
        cancelledBy: "manager-1",
        cancelReason: null,
      }),
    });
    const { unmount } = renderWithProviders(<ManagerOrderDetail orderId="order-1" />, {
      user: manager,
    });
    expect(await screen.findByText(/Cancelled by the store manager\./)).toBeInTheDocument();
    expect(screen.queryByText(/Reason:/)).not.toBeInTheDocument();
    unmount();

    detailHandler({
      order: makeManagerOrder({
        status: "cancelled",
        cancelledBy: null,
        cancelReason: "Customer changed their mind.",
      }),
    });
    renderWithProviders(<ManagerOrderDetail orderId="order-1" />, { user: manager });
    expect(
      await screen.findByText(/This order was cancelled\. Reason: Customer changed their mind\./),
    ).toBeInTheDocument();
  });
});
