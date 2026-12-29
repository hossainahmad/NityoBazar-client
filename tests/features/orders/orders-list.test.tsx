import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { OrdersList } from "@/features/orders/components/orders-list";
import { formatDateTime } from "@/lib/format";
import { makeOrder, makeOrderGroup, makePayment, makeUser } from "../../fixtures/phase5";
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
  usePathname: () => "/dashboard/orders",
}));

const customer = makeUser();

function listResponse(
  groups: ReturnType<typeof makeOrderGroup>[],
  meta: { page: number; limit: number; total: number; totalPages: number },
): FakeResponse {
  return okEnvelope({ groups }, { meta });
}

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("OrdersList", () => {
  it("renders the header and loading skeleton while orders load", () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise(() => {})),
    );
    renderWithProviders(<OrdersList />, { user: customer });

    expect(screen.getByRole("heading", { name: "Order history" })).toBeInTheDocument();
    expect(document.querySelector('[aria-label="Loading orders"]')).not.toBeNull();
    expect(screen.getByRole("link", { name: "Continue shopping" })).toHaveAttribute(
      "href",
      "/shop",
    );
  });

  it("directs expired sessions to login with the orders return path", async () => {
    stubFetch(() => errorEnvelope(401, "UNAUTHENTICATED", "Authentication required."));
    renderWithProviders(<OrdersList />, { user: customer });

    expect(
      await screen.findByText("Please sign in to view your orders."),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Log in" })).toHaveAttribute(
      "href",
      "/login?next=%2Fdashboard%2Forders",
    );
  });

  it("shows a retryable error when the order list fails to load", async () => {
    const user = userEvent.setup();
    let calls = 0;
    stubFetch((url) => {
      if (url === "/api/orders?page=1&limit=10") {
        calls += 1;
        if (calls === 1) {
          return errorEnvelope(500, "INTERNAL_ERROR", "The order database is down.");
        }
        return listResponse([makeOrderGroup()], {
          page: 1,
          limit: 10,
          total: 1,
          totalPages: 1,
        });
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });
    renderWithProviders(<OrdersList />, { user: customer });

    expect(
      await screen.findByRole("heading", { name: "We couldn't load your orders." }),
    ).toBeInTheDocument();
    expect(screen.getByText("The order database is down.")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByText("NB-20261228-0001")).toBeInTheDocument();
    expect(calls).toBe(2);
  });

  it("shows the empty state when there are no orders", async () => {
    stubFetch(() =>
      listResponse([], { page: 1, limit: 10, total: 0, totalPages: 1 }),
    );
    renderWithProviders(<OrdersList />, { user: customer });

    expect(
      await screen.findByText("You haven't placed any orders yet."),
    ).toBeInTheDocument();
    expect(screen.getByText("No orders yet")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Start shopping" })).toHaveAttribute(
      "href",
      "/shop",
    );
    expect(
      screen.queryByRole("navigation", { name: "Order history pagination" }),
    ).not.toBeInTheDocument();
  });

  it("renders grouped checkouts with payment and order status badges", async () => {
    const order = makeOrder();
    const group = makeOrderGroup({ orders: [order], createdAt: order.createdAt });
    stubFetch((url) => {
      if (url === "/api/orders?page=1&limit=10") {
        return listResponse([group], { page: 1, limit: 10, total: 1, totalPages: 1 });
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });
    renderWithProviders(<OrdersList />, { user: customer });

    const article = await screen.findByRole("article", {
      name: `Checkout placed ${formatDateTime(group.createdAt)}`,
    });
    const scope = within(article);
    expect(
      scope.getByRole("heading", { name: formatDateTime(group.createdAt) }),
    ).toBeInTheDocument();
    expect(scope.getAllByText("Pending").length).toBeGreaterThanOrEqual(1);
    expect(scope.getByText("Unpaid")).toBeInTheDocument();
    expect(scope.getByText("Cash on delivery")).toBeInTheDocument();
    expect(
      scope.getByText(/1 store order · 2 items · Total/),
    ).toBeInTheDocument();
    expect(scope.getByText("NB-20261228-0001")).toBeInTheDocument();
    expect(scope.getByText("Shonali Bazar · 1 item · ৳164")).toBeInTheDocument();
    expect(
      scope.getByRole("link", { name: "View order NB-20261228-0001" }),
    ).toHaveAttribute("href", "/dashboard/orders/order-1");
    expect(scope.getByRole("button", { name: "Cancel order" })).toBeEnabled();
    expect(
      screen.queryByRole("navigation", { name: "Order history pagination" }),
    ).not.toBeInTheDocument();
  });

  it("falls back to the group payment status badge when no payment record is attached", async () => {
    const group = makeOrderGroup({
      payment: null,
      paymentStatus: "paid",
      canCancel: false,
    });
    stubFetch(() =>
      listResponse([group], { page: 1, limit: 10, total: 1, totalPages: 1 }),
    );
    renderWithProviders(<OrdersList />, { user: customer });

    const article = await screen.findByRole("article");
    const scope = within(article);
    expect(scope.getAllByText("Paid").length).toBeGreaterThanOrEqual(1);
    expect(scope.queryByRole("button", { name: "Cancel order" })).not.toBeInTheDocument();
  });

  it("hides the cancel action for groups that cannot be cancelled", async () => {
    stubFetch(() =>
      listResponse([makeOrderGroup({ canCancel: false })], {
        page: 1,
        limit: 10,
        total: 1,
        totalPages: 1,
      }),
    );
    renderWithProviders(<OrdersList />, { user: customer });

    expect(await screen.findByText("NB-20261228-0001")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Cancel order" })).not.toBeInTheDocument();
  });

  it("cancels a multi-store checkout through the inline panel and refreshes the list", async () => {
    const user = userEvent.setup();
    const first = makeOrder({ id: "order-1", orderNumber: "NB-1" });
    const second = makeOrder({
      id: "order-2",
      orderNumber: "NB-2",
      store: {
        id: "store-2",
        name: "Meena Grocery",
        slug: "meena-grocery",
        logoUrl: null,
        address: "Road 3, Uttara",
        phone: "+880 1711-000104",
      },
    });
    let cancelled = false;
    const group = () =>
      makeOrderGroup({
        orders: cancelled
          ? [
              makeOrder({ ...first, status: "cancelled", cancelledBy: "user-1" }),
              makeOrder({ ...second, status: "cancelled", cancelledBy: "user-1" }),
            ]
          : [first, second],
        canCancel: !cancelled,
      });
    let listCalls = 0;
    const fetchMock = stubFetch((url, init) => {
      if (url === "/api/orders?page=1&limit=10" && init.method === "GET") {
        listCalls += 1;
        return listResponse([group()], { page: 1, limit: 10, total: 1, totalPages: 1 });
      }
      if (url === "/api/orders/order-1/cancel" && init.method === "POST") {
        cancelled = true;
        return okEnvelope({
          orders: group().orders,
          payment: makePayment({ status: "cancelled" }),
        });
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });
    renderWithProviders(<OrdersList />, { user: customer });

    expect(await screen.findByText("NB-1")).toBeInTheDocument();
    const article = screen.getByRole("article");
    const scope = within(article);
    expect(scope.getByText(/2 store orders · 2 items · Total/)).toBeInTheDocument();

    await user.click(scope.getByRole("button", { name: "Cancel order" }));

    const panel = screen.getByRole("group", {
      name: "Cancel order 2 store orders (NB-1 + more)",
    });
    expect(
      within(panel).getByText("Cancel order 2 store orders (NB-1 + more)?"),
    ).toBeInTheDocument();
    expect(
      within(panel).getByText(
        "Cancelling any store order in this checkout cancels all 2 orders together.",
      ),
    ).toBeInTheDocument();

    await user.click(within(panel).getByRole("button", { name: "Yes, cancel order" }));

    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith(
        "Order 2 store orders (NB-1 + more) cancelled.",
      );
    });
    const postCall = fetchMock.mock.calls.find(
      ([url, init]) => url === "/api/orders/order-1/cancel" && init?.method === "POST",
    );
    expect(postCall).toBeDefined();
    expect(requestBody(postCall![1] as RequestInit)).toEqual({});
    await waitFor(() => {
      expect(
        screen.queryByRole("group", { name: "Cancel order 2 store orders (NB-1 + more)" }),
      ).not.toBeInTheDocument();
    });
    await waitFor(() => {
      expect(listCalls).toBeGreaterThanOrEqual(2);
    });
  });

  it("closes the cancel panel when Keep order is clicked", async () => {
    const user = userEvent.setup();
    stubFetch(() =>
      listResponse([makeOrderGroup()], { page: 1, limit: 10, total: 1, totalPages: 1 }),
    );
    renderWithProviders(<OrdersList />, { user: customer });

    await screen.findByText("NB-20261228-0001");
    await user.click(screen.getByRole("button", { name: "Cancel order" }));
    expect(screen.getByRole("group", { name: "Cancel order NB-20261228-0001" })).toBeInTheDocument();
    expect(
      screen.getByText("Cancelling this order cancels the whole checkout."),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Keep order" }));
    expect(
      screen.queryByRole("group", { name: "Cancel order NB-20261228-0001" }),
    ).not.toBeInTheDocument();
  });

  it("paginates through checkouts using server meta", async () => {
    const user = userEvent.setup();
    const requestedPages: number[] = [];
    stubFetch((url) => {
      if (!url.startsWith("/api/orders?")) {
        return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
      }
      const search = new URLSearchParams(url.split("?")[1]);
      const page = Number(search.get("page"));
      requestedPages.push(page);
      const group = makeOrderGroup({
        checkoutGroup: `group-${page}`,
        orders: [makeOrder({ id: `order-${page}`, orderNumber: `NB-${page}` })],
      });
      return listResponse([group], { page, limit: 10, total: 25, totalPages: 3 });
    });
    renderWithProviders(<OrdersList />, { user: customer });

    expect(await screen.findByText("Page 1 of 3 · 25 checkouts")).toBeInTheDocument();
    const nav = screen.getByRole("navigation", { name: "Order history pagination" });
    const scope = within(nav);
    expect(scope.getByRole("button", { name: "Previous" })).toBeDisabled();
    expect(scope.getByRole("button", { name: "Next" })).toBeEnabled();

    await user.click(scope.getByRole("button", { name: "Next" }));
    expect(await screen.findByText("Page 2 of 3 · 25 checkouts")).toBeInTheDocument();
    expect(scope.getByRole("button", { name: "Previous" })).toBeEnabled();
    expect(scope.getByRole("button", { name: "Next" })).toBeEnabled();
    expect(screen.getByText("NB-2")).toBeInTheDocument();

    await user.click(scope.getByRole("button", { name: "Next" }));
    expect(await screen.findByText("Page 3 of 3 · 25 checkouts")).toBeInTheDocument();
    expect(scope.getByRole("button", { name: "Previous" })).toBeEnabled();
    expect(scope.getByRole("button", { name: "Next" })).toBeDisabled();

    expect(requestedPages).toEqual([1, 2, 3]);
  });

  it("starts at the initial page prop when one is supplied", async () => {
    const urls: string[] = [];
    stubFetch((url) => {
      urls.push(url);
      return listResponse([makeOrderGroup()], {
        page: 2,
        limit: 10,
        total: 15,
        totalPages: 2,
      });
    });
    renderWithProviders(<OrdersList initialPage={2} />, { user: customer });

    expect(await screen.findByText("Page 2 of 2 · 15 checkouts")).toBeInTheDocument();
    expect(urls).toContain("/api/orders?page=2&limit=10");
  });
});
