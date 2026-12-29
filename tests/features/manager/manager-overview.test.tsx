import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ManagerOverviewView } from "@/features/manager/components/manager-overview";
import { formatBDT } from "@/lib/format";
import {
  makeManagerOrder,
  makeManagerOverview,
  makeManagerOverviewResult,
  makeManagerStore,
  makeManagerUser,
} from "../../fixtures/manager";
import { errorEnvelope, okEnvelope, stubFetch } from "../../helpers/fetch";
import { createTestQueryClient, renderWithProviders } from "../../helpers/render";

vi.mock("next/navigation", () => ({
  usePathname: () => "/manager",
}));

const manager = makeManagerUser();

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("ManagerOverviewView", () => {
  it("shows a loading skeleton while the overview loads", () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise(() => {})),
    );
    renderWithProviders(<ManagerOverviewView />, { user: manager });

    expect(document.querySelector('[aria-label="Loading manager workspace"]')).not.toBeNull();
  });

  it("renders the assigned store, all eight statistics and recent orders", async () => {
    const result = makeManagerOverviewResult({
      overview: makeManagerOverview({
        totalProducts: 12,
        availableProducts: 8,
        lowStockProducts: 2,
        outOfStockProducts: 1,
        totalOrders: 5,
        pendingOrders: 2,
        completedOrders: 3,
        totalSales: 123400,
        recentOrders: [
          makeManagerOrder({
            id: "order-1",
            orderNumber: "NB-20261228-0001",
            status: "pending",
            paymentStatus: "unpaid",
            total: 16400,
            items: [
              {
                productId: "product-1",
                name: "Fresh Tomatoes",
                image: null,
                unit: "1 kg",
                regularPrice: 6000,
                unitPrice: 5200,
                quantity: 2,
                lineTotal: 10400,
              },
            ],
          }),
        ],
      }),
      store: makeManagerStore(),
    });
    stubFetch((url) => {
      if (url === "/api/manager/overview") return okEnvelope(result);
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    renderWithProviders(<ManagerOverviewView />, { user: manager });

    expect(await screen.findByRole("heading", { name: "Shonali Bazar" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Store overview" })).toBeInTheDocument();
    expect(screen.getByText("Track your assigned store's products, inventory and orders at a glance.")).toBeInTheDocument();

    const header = screen.getByRole("heading", { name: "Store overview" }).closest("header") as HTMLElement;
    const headerActions = within(header).getByRole("link", { name: "Manage orders" })
      .parentElement as HTMLElement;
    expect(within(headerActions).getByRole("link", { name: "Add product" })).toHaveAttribute(
      "href",
      "/manager/products/new",
    );
    expect(within(headerActions).getByRole("link", { name: "Manage orders" })).toHaveAttribute(
      "href",
      "/manager/orders",
    );

    const nav = screen.getByRole("navigation", { name: "Manager workspace" });
    expect(within(nav).getByRole("link", { name: "Overview" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(within(nav).getByRole("link", { name: "My store" })).toHaveAttribute(
      "href",
      "/manager/store",
    );
    expect(within(nav).getByRole("link", { name: "Orders" })).toHaveAttribute(
      "href",
      "/manager/orders",
    );
    expect(within(nav).getByRole("link", { name: "Profile" })).toHaveAttribute(
      "href",
      "/manager/profile",
    );

    const storeSection = screen
      .getByRole("heading", { name: "Shonali Bazar" })
      .closest("section") as HTMLElement;
    const storeScope = within(storeSection);
    expect(storeScope.getByText("Assigned store")).toBeInTheDocument();
    expect(storeScope.getByText("Active")).toBeInTheDocument();
    expect(storeScope.getByText("House 12, Road 5, Dhanmondi, Dhaka")).toBeInTheDocument();
    expect(storeScope.getByText("+880 1711-000103")).toBeInTheDocument();
    expect(storeScope.getByText("8:00 AM – 10:00 PM daily")).toBeInTheDocument();
    expect(storeScope.getByRole("link", { name: "My store" })).toHaveAttribute(
      "href",
      "/manager/store",
    );
    expect(storeScope.getByRole("link", { name: "View public store page" })).toHaveAttribute(
      "href",
      "/stores/shonali-bazar",
    );

    const statsSection = screen.getByRole("region", { name: "Store statistics" });
    const statCards = within(statsSection).getAllByText(
      /^(Total products|Available products|Low stock|Out of stock|Total orders|Pending orders|Completed orders|Total sales)$/,
    );
    expect(statCards).toHaveLength(8);

    const expectStat = (label: string, value: string, hint: string) => {
      const card = within(statsSection).getByText(label, { selector: "p" }).parentElement as HTMLElement;
      expect(within(card).getByText(value)).toBeInTheDocument();
      expect(within(card).getByText(hint)).toBeInTheDocument();
    };
    expectStat("Total products", "12", "All products in your store");
    expectStat("Available products", "8", "Active and in stock");
    expectStat("Low stock", "2", "At or below threshold");
    expectStat("Out of stock", "1", "Active with zero stock");
    expectStat("Total orders", "5", "Orders for your store");
    expectStat("Pending orders", "2", "Waiting to be confirmed");
    expectStat("Completed orders", "3", "Delivered to customers");
    expectStat("Total sales", formatBDT(123400), "Delivered order value");

    const recent = screen
      .getByRole("heading", { name: "Recent orders" })
      .closest("section") as HTMLElement;
    const recentScope = within(recent);
    expect(recentScope.getByRole("link", { name: "View all orders" })).toHaveAttribute(
      "href",
      "/manager/orders",
    );
    const row = recentScope.getByText("NB-20261228-0001").closest("li") as HTMLElement;
    const rowScope = within(row);
    expect(rowScope.getByText("Pending")).toBeInTheDocument();
    expect(rowScope.getByText("Unpaid")).toBeInTheDocument();
    expect(rowScope.getByText(/Ayesha Rahman · 1 item ·/)).toBeInTheDocument();
    expect(rowScope.getByText(formatBDT(16400))).toBeInTheDocument();
    expect(rowScope.getByRole("link", { name: "View order NB-20261228-0001" })).toHaveAttribute(
      "href",
      "/manager/orders/order-1",
    );
  });

  it("shows an empty recent-orders state and an inactive store badge", async () => {
    stubFetch(() =>
      okEnvelope(
        makeManagerOverviewResult({
          overview: makeManagerOverview({ recentOrders: [] }),
          store: makeManagerStore({ isActive: false, openingHours: null }),
        }),
      ),
    );
    renderWithProviders(<ManagerOverviewView />, { user: manager });

    expect(await screen.findByText("No orders yet.")).toBeInTheDocument();
    expect(
      screen.getByText(
        "When customers place orders at your store, the latest ones will show up here.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("Inactive")).toBeInTheDocument();
    expect(screen.queryByText("8:00 AM – 10:00 PM daily")).not.toBeInTheDocument();
  });

  it("directs expired sessions to login preserving the manager overview path", async () => {
    stubFetch(() => errorEnvelope(401, "UNAUTHENTICATED", "Authentication required."));
    renderWithProviders(<ManagerOverviewView />, { user: manager });

    expect(
      await screen.findByRole("heading", { name: "Please sign in to your manager workspace." }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Log in" })).toHaveAttribute(
      "href",
      "/login?next=%2Fmanager",
    );
  });

  it("explains when no store is assigned to the manager", async () => {
    stubFetch(() =>
      errorEnvelope(404, "MANAGER_STORE_NOT_FOUND", "No store is assigned to your account."),
    );
    renderWithProviders(<ManagerOverviewView />, { user: manager });

    expect(
      await screen.findByRole("heading", { name: "No store assigned yet" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Store assignment pending")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "View profile" })).toHaveAttribute(
      "href",
      "/manager/profile",
    );
  });

  it("shows a retryable error when the overview request fails", async () => {
    const user = userEvent.setup();
    let calls = 0;
    const result = makeManagerOverviewResult();
    const queryClient = createTestQueryClient();
    queryClient.setDefaultOptions({
      queries: { retry: false, retryDelay: 0, staleTime: 0, gcTime: 0 },
      mutations: { retry: false },
    });
    stubFetch((url) => {
      if (url === "/api/manager/overview") {
        calls += 1;
        if (calls === 1) {
          return errorEnvelope(500, "INTERNAL_ERROR", "Overview database is down.");
        }
        return okEnvelope(result);
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });
    renderWithProviders(<ManagerOverviewView />, { user: manager, queryClient });

    expect(
      await screen.findByRole("heading", { name: "We couldn't load your store overview." }),
    ).toBeInTheDocument();
    expect(screen.getByText("Overview database is down.")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByRole("heading", { name: "Store overview" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Shonali Bazar" })).toBeInTheDocument();
    expect(calls).toBe(2);
  });
});
