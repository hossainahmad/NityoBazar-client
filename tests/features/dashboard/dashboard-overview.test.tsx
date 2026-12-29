import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { DashboardOverview } from "@/features/dashboard/components/dashboard-overview";
import { formatBDT, formatDateTime } from "@/lib/format";
import { makeOrder, makeOverview, makeUser } from "../../fixtures/phase5";
import { errorEnvelope, okEnvelope, stubFetch, type FakeResponse } from "../../helpers/fetch";
import { renderWithProviders } from "../../helpers/render";

vi.mock("next/navigation", () => ({
  usePathname: () => "/dashboard",
}));

const customer = makeUser();

afterEach(() => {
  vi.unstubAllGlobals();
});

function respond(url: string, response: FakeResponse): FakeResponse {
  if (url === "/api/orders/overview") return response;
  return errorEnvelope(404, "NOT_FOUND", `Unexpected ${url}`);
}

describe("DashboardOverview", () => {
  it("renders the greeting and loading skeleton while the overview loads", () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise(() => {})),
    );

    renderWithProviders(<DashboardOverview />, { user: customer });

    expect(screen.getByRole("heading", { name: "Welcome back, Ayesha" })).toBeInTheDocument();
    expect(document.querySelector('[aria-label="Loading order overview"]')).not.toBeNull();
    expect(screen.getByRole("navigation", { name: "Dashboard" })).toBeInTheDocument();
  });

  it("renders stats and recent orders returned by the server", async () => {
    const order = makeOrder();
    const overview = makeOverview({
      totalOrders: 5,
      pendingOrders: 2,
      completedOrders: 2,
      cancelledOrders: 1,
      recentOrders: [order],
    });
    stubFetch((url) => respond(url, okEnvelope({ overview })));
    renderWithProviders(<DashboardOverview />, { user: customer });

    expect(await screen.findByText("Recent orders")).toBeInTheDocument();
    const stats = within(screen.getByRole("region", { name: "Order statistics" }));
    expect(stats.getByText("Total orders")).toBeInTheDocument();
    expect(stats.getByText("In progress")).toBeInTheDocument();
    expect(stats.getByText("Delivered")).toBeInTheDocument();
    expect(stats.getByText("Cancelled")).toBeInTheDocument();
    expect(stats.getByText("5")).toBeInTheDocument();
    expect(stats.getAllByText("2", { selector: "p" })).toHaveLength(2);
    expect(stats.getByText("1", { selector: "p" })).toBeInTheDocument();

    expect(screen.getByRole("link", { name: "View all orders" })).toHaveAttribute(
      "href",
      "/dashboard/orders",
    );
    expect(screen.getByRole("link", { name: "Continue shopping" })).toHaveAttribute(
      "href",
      "/shop",
    );
    expect(screen.getByText("NB-20261228-0001")).toBeInTheDocument();
    expect(screen.getByText("Pending")).toBeInTheDocument();
    expect(screen.getByText("Unpaid")).toBeInTheDocument();
    expect(
      screen.getByText(
        `Shonali Bazar · 1 item · ${formatDateTime(order.createdAt)}`,
      ),
    ).toBeInTheDocument();
    expect(screen.getByText(formatBDT(order.total))).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "View order NB-20261228-0001" }),
    ).toHaveAttribute("href", "/dashboard/orders/order-1");
    expect(
      screen.getByText("Order totals and statuses are always read live from the NityoBazar server."),
    ).toBeInTheDocument();
  });

  it("shows the empty recent-orders state when there are no orders", async () => {
    const overview = makeOverview({
      totalOrders: 0,
      pendingOrders: 0,
      completedOrders: 0,
      cancelledOrders: 0,
      recentOrders: [],
    });
    stubFetch((url) => respond(url, okEnvelope({ overview })));
    renderWithProviders(<DashboardOverview />, { user: customer });

    expect(await screen.findByText("No orders yet.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Start shopping" })).toHaveAttribute("href", "/shop");
    expect(
      screen.queryByText(
        "Order totals and statuses are always read live from the NityoBazar server.",
      ),
    ).not.toBeInTheDocument();
  });

  it("directs expired sessions to login", async () => {
    stubFetch((url) =>
      respond(url, errorEnvelope(401, "UNAUTHENTICATED", "Authentication required.")),
    );
    renderWithProviders(<DashboardOverview />, { user: customer });

    expect(
      await screen.findByRole("heading", { name: "Please sign in to view your dashboard." }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Log in" })).toHaveAttribute(
      "href",
      "/login?next=%2Fdashboard",
    );
  });

  it("shows a retryable error when the overview fails to load", async () => {
    const user = userEvent.setup();
    let calls = 0;
    const overview = makeOverview();
    stubFetch((url) => {
      calls += 1;
      if (calls === 1) {
        return respond(url, errorEnvelope(500, "INTERNAL_ERROR", "The order database is down."));
      }
      return respond(url, okEnvelope({ overview }));
    });
    renderWithProviders(<DashboardOverview />, { user: customer });

    expect(
      await screen.findByRole("heading", { name: "We couldn't load your dashboard." }),
    ).toBeInTheDocument();
    expect(screen.getByText("The order database is down.")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByText("Recent orders")).toBeInTheDocument();
    expect(calls).toBe(2);
  });

  it("falls back to a generic greeting when there is no seeded user name", () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise(() => {})),
    );
    renderWithProviders(<DashboardOverview />, { user: null });

    expect(screen.getByRole("heading", { name: "Welcome back, there" })).toBeInTheDocument();
  });
});
