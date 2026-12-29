import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ManagerOrdersList } from "@/features/manager/components/manager-orders-list";
import { formatBDT } from "@/lib/format";
import {
  makeManagerOrder,
  makeManagerOrderCustomer,
  makeManagerUser,
} from "../../fixtures/manager";
import { makeOrderItem } from "../../fixtures/phase5";
import { errorEnvelope, okEnvelope, stubFetch } from "../../helpers/fetch";
import { renderWithProviders } from "../../helpers/render";

vi.mock("next/navigation", () => ({
  usePathname: () => "/manager/orders",
}));

const manager = makeManagerUser();

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("ManagerOrdersList", () => {
  it("shows a loading skeleton while orders load", () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise(() => {})),
    );
    renderWithProviders(<ManagerOrdersList />, { user: manager });

    expect(document.querySelector('[aria-label="Loading manager workspace"]')).not.toBeNull();
  });

  it("renders order cards with customer, delivery, totals, badges and detail links", async () => {
    const first = makeManagerOrder({
      id: "order-1",
      orderNumber: "NB-20261228-0001",
      status: "confirmed",
      paymentStatus: "paid",
      paymentMethod: "sslcommerz",
      total: 16400,
      items: [makeOrderItem(), makeOrderItem({ productId: "product-2", name: "Organic Honey" })],
      customer: makeManagerOrderCustomer({
        name: "Ayesha Rahman",
        email: "ayesha@example.com",
      }),
    });
    const second = makeManagerOrder({
      id: "order-2",
      orderNumber: "NB-20261228-0002",
      status: "pending",
      paymentStatus: "unpaid",
      paymentMethod: "cod",
      total: 12000,
      customer: makeManagerOrderCustomer({ name: "", email: "", phone: null }),
    });
    const fetchMock = stubFetch((url) => {
      if (url.startsWith("/api/manager/orders?")) {
        return okEnvelope(
          { orders: [first, second] },
          { meta: { page: 1, limit: 10, total: 2, totalPages: 1 } },
        );
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    renderWithProviders(<ManagerOrdersList />, { user: manager });

    expect(await screen.findByRole("heading", { name: "NB-20261228-0001" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Orders" })).toBeInTheDocument();
    expect(fetchMock.mock.calls[0]?.[0]).toBe("/api/manager/orders?page=1&limit=10");

    const firstCard = screen.getByRole("article", { name: "Order NB-20261228-0001" });
    const firstScope = within(firstCard);
    expect(firstScope.getByText("Confirmed")).toBeInTheDocument();
    expect(firstScope.getByText("Paid")).toBeInTheDocument();
    expect(firstScope.getByText("Online payment (SSLCommerz)")).toBeInTheDocument();
    expect(firstScope.getByText(/Placed .* · 2 items/)).toBeInTheDocument();
    expect(firstScope.getByText("Ayesha Rahman")).toBeInTheDocument();
    expect(firstScope.getByText("ayesha@example.com")).toBeInTheDocument();
    expect(firstScope.getByText("Deliver to Ayesha Rahman · +8801711000000")).toBeInTheDocument();
    expect(firstScope.getByText(formatBDT(16400))).toBeInTheDocument();
    expect(
      firstScope.getByRole("link", { name: "View order NB-20261228-0001" }),
    ).toHaveAttribute("href", "/manager/orders/order-1");

    const secondCard = screen.getByRole("article", { name: "Order NB-20261228-0002" });
    const secondScope = within(secondCard);
    expect(secondScope.getByText("Pending")).toBeInTheDocument();
    expect(secondScope.getByText("Unpaid")).toBeInTheDocument();
    expect(secondScope.getByText("Cash on delivery")).toBeInTheDocument();
    expect(secondScope.getByText(/Placed .* · 1 item$/)).toBeInTheDocument();
    expect(secondScope.queryByText("ayesha@example.com")).not.toBeInTheDocument();
    expect(secondScope.getByText(formatBDT(12000))).toBeInTheDocument();
    expect(
      secondScope.getByRole("link", { name: "View order NB-20261228-0002" }),
    ).toHaveAttribute("href", "/manager/orders/order-2");

    expect(screen.queryByRole("navigation", { name: "Orders pagination" })).not.toBeInTheDocument();
  });

  it("starts on the provided page and paginates with previous/next", async () => {
    const user = userEvent.setup();
    const orderUrls: string[] = [];
    stubFetch((url) => {
      if (url.startsWith("/api/manager/orders?")) {
        orderUrls.push(url);
        const params = new URLSearchParams(url.split("?")[1]);
        const page = Number(params.get("page"));
        return okEnvelope(
          { orders: [makeManagerOrder({ id: `order-page-${page}` })] },
          { meta: { page, limit: 10, total: 25, totalPages: 3 } },
        );
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    renderWithProviders(<ManagerOrdersList initialPage={2} />, { user: manager });

    const pagination = await screen.findByRole("navigation", { name: "Orders pagination" });
    expect(within(pagination).getByText("Page 2 of 3 · 25 orders")).toBeInTheDocument();
    expect(orderUrls[0]).toBe("/api/manager/orders?page=2&limit=10");
    expect(within(pagination).getByRole("button", { name: "Previous" })).toBeEnabled();
    expect(within(pagination).getByRole("button", { name: "Next" })).toBeEnabled();

    await user.click(within(pagination).getByRole("button", { name: "Next" }));

    expect(
      await within(pagination).findByText("Page 3 of 3 · 25 orders"),
    ).toBeInTheDocument();
    expect(orderUrls).toContain("/api/manager/orders?page=3&limit=10");
    expect(within(pagination).getByRole("button", { name: "Next" })).toBeDisabled();

    await user.click(within(pagination).getByRole("button", { name: "Previous" }));

    expect(
      await within(pagination).findByText("Page 2 of 3 · 25 orders"),
    ).toBeInTheDocument();
    expect(orderUrls[orderUrls.length - 1]).toBe("/api/manager/orders?page=2&limit=10");
    expect(orderUrls).not.toContain("/api/manager/orders?page=1&limit=10");
  });

  it("filters by search and status, then clears filters back to page 1", async () => {
    const user = userEvent.setup();
    const orderUrls: string[] = [];
    stubFetch((url) => {
      if (url.startsWith("/api/manager/orders?")) {
        orderUrls.push(url);
        return okEnvelope(
          { orders: [makeManagerOrder()] },
          { meta: { page: 1, limit: 10, total: 1, totalPages: 1 } },
        );
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    renderWithProviders(<ManagerOrdersList />, { user: manager });

    await screen.findByRole("heading", { name: "NB-20261228-0001" });
    const filters = screen.getByRole("form", { name: "Order filters" });
    const filtersScope = within(filters);

    expect(filtersScope.queryByRole("button", { name: "Clear filters" })).not.toBeInTheDocument();

    await user.type(filtersScope.getByLabelText("Search orders"), "  NB-1 ");
    await user.click(filtersScope.getByRole("button", { name: "Search" }));

    await waitFor(() => {
      expect(orderUrls[orderUrls.length - 1]).toBe(
        "/api/manager/orders?page=1&limit=10&q=NB-1",
      );
    });

    await user.selectOptions(filtersScope.getByLabelText("Order status"), "delivered");

    await waitFor(() => {
      expect(orderUrls[orderUrls.length - 1]).toBe(
        "/api/manager/orders?page=1&limit=10&q=NB-1&status=delivered",
      );
    });

    expect(filtersScope.getAllByRole("option").map((option) => option.textContent)).toEqual([
      "All statuses",
      "Pending",
      "Confirmed",
      "Processing",
      "Ready for delivery",
      "Out for delivery",
      "Delivered",
      "Cancelled",
    ]);

    await user.click(filtersScope.getByRole("button", { name: "Clear filters" }));

    await waitFor(() => {
      expect(orderUrls[orderUrls.length - 1]).toBe("/api/manager/orders?page=1&limit=10");
    });
    expect(filtersScope.getByLabelText("Search orders")).toHaveValue("");
    expect(filtersScope.getByLabelText("Order status")).toHaveValue("all");
    expect(filtersScope.queryByRole("button", { name: "Clear filters" })).not.toBeInTheDocument();
  });

  it("shows the unfiltered empty state and filtered no-match state with clear filters", async () => {
    const user = userEvent.setup();
    const orderUrls: string[] = [];
    stubFetch((url) => {
      if (url.startsWith("/api/manager/orders?")) {
        orderUrls.push(url);
        return okEnvelope(
          { orders: [] },
          { meta: { page: 1, limit: 10, total: 0, totalPages: 0 } },
        );
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    renderWithProviders(<ManagerOrdersList />, { user: manager });

    expect(
      await screen.findByRole("heading", {
        name: "Your store hasn't received any orders yet.",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText("No orders yet")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Go to my store" })).toHaveAttribute(
      "href",
      "/manager/store",
    );

    const filters = screen.getByRole("form", { name: "Order filters" });
    await user.type(within(filters).getByLabelText("Search orders"), "zzz");
    await user.click(within(filters).getByRole("button", { name: "Search" }));

    expect(
      await screen.findByRole("heading", { name: "No orders match these filters." }),
    ).toBeInTheDocument();
    expect(screen.getByText("No matches")).toBeInTheDocument();
    expect(orderUrls[orderUrls.length - 1]).toBe("/api/manager/orders?page=1&limit=10&q=zzz");

    const clearButtons = screen.getAllByRole("button", { name: "Clear filters" });
    expect(clearButtons.length).toBeGreaterThanOrEqual(1);
    await user.click(clearButtons[0]!);

    await waitFor(() => {
      expect(orderUrls[orderUrls.length - 1]).toBe("/api/manager/orders?page=1&limit=10");
    });
    expect(
      await screen.findByRole("heading", {
        name: "Your store hasn't received any orders yet.",
      }),
    ).toBeInTheDocument();
  });

  it("redirects expired sessions to login preserving the orders path", async () => {
    stubFetch(() => errorEnvelope(401, "UNAUTHENTICATED", "Authentication required."));
    renderWithProviders(<ManagerOrdersList />, { user: manager });

    expect(
      await screen.findByRole("heading", { name: "Please sign in to manage orders." }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Log in" })).toHaveAttribute(
      "href",
      "/login?next=%2Fmanager%2Forders",
    );
  });

  it("explains when no store is assigned", async () => {
    stubFetch(() =>
      errorEnvelope(404, "MANAGER_STORE_NOT_FOUND", "No store assigned to this manager."),
    );
    renderWithProviders(<ManagerOrdersList />, { user: manager });

    expect(await screen.findByRole("heading", { name: "No store assigned yet" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "View profile" })).toHaveAttribute(
      "href",
      "/manager/profile",
    );
  });

  it("shows a retryable error when orders fail to load", async () => {
    const user = userEvent.setup();
    let calls = 0;
    stubFetch((url) => {
      if (url.startsWith("/api/manager/orders?")) {
        calls += 1;
        if (calls === 1) {
          return errorEnvelope(500, "INTERNAL_ERROR", "Orders database is down.");
        }
        return okEnvelope(
          { orders: [makeManagerOrder()] },
          { meta: { page: 1, limit: 10, total: 1, totalPages: 1 } },
        );
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    renderWithProviders(<ManagerOrdersList />, { user: manager });

    expect(
      await screen.findByRole("heading", { name: "We couldn't load store orders." }),
    ).toBeInTheDocument();
    expect(screen.getByText("Orders database is down.")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByRole("heading", { name: "NB-20261228-0001" })).toBeInTheDocument();
    expect(calls).toBe(2);
  });
});
