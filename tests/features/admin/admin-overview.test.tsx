import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AdminOverviewView } from "@/features/admin/components/admin-overview";
import {
  makeAdminAnalytics,
  makeAdminOverview,
  makeAdminUser,
} from "../../fixtures/admin";
import { errorEnvelope, okEnvelope, stubFetch } from "../../helpers/fetch";
import { renderWithProviders } from "../../helpers/render";

vi.mock("next/navigation", () => ({
  usePathname: () => "/admin",
}));

const admin = makeAdminUser();

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("AdminOverviewView", () => {
  it("shows a loading skeleton while the overview loads", () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise(() => {})),
    );
    renderWithProviders(<AdminOverviewView />, { user: admin });

    expect(document.querySelector('[aria-label="Loading administrator workspace"]')).not.toBeNull();
  });

  it("renders platform stats, recent orders, catalogue health and analytics", async () => {
    const overview = makeAdminOverview();
    const analytics = makeAdminAnalytics();
    const fetchMock = stubFetch((url, init) => {
      if (url === "/api/admin/overview" && init.method === "GET") {
        return okEnvelope({ overview });
      }
      if (url === "/api/admin/analytics?days=14" && init.method === "GET") {
        return okEnvelope({ analytics });
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    renderWithProviders(<AdminOverviewView />, { user: admin });

    expect(
      await screen.findByRole("heading", { level: 1, name: "Platform overview" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Monitor NityoBazar accounts, catalogue health, orders and sales at a glance.",
      ),
    ).toBeInTheDocument();

    const nav = screen.getByRole("navigation", { name: "Admin workspace" });
    expect(within(nav).getByRole("link", { name: "Overview" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(within(nav).getByRole("link", { name: "Managers" })).toHaveAttribute(
      "href",
      "/admin/managers",
    );
    expect(within(nav).getByRole("link", { name: "Stores" })).toHaveAttribute(
      "href",
      "/admin/stores",
    );
    expect(within(nav).getByRole("link", { name: "Categories" })).toHaveAttribute(
      "href",
      "/admin/categories",
    );
    expect(within(nav).getByRole("link", { name: "Transactions" })).toHaveAttribute(
      "href",
      "/admin/transactions",
    );
    expect(within(nav).getByRole("link", { name: "Profile" })).toHaveAttribute(
      "href",
      "/admin/profile",
    );

    const stats = await screen.findByRole("region", { name: "Platform statistics" });
    expect(within(stats).getByText("৳1,234")).toBeInTheDocument();
    expect(within(stats).getByText("Total revenue")).toBeInTheDocument();
    expect(within(stats).getByText("Total orders")).toBeInTheDocument();
    expect(within(stats).getAllByText("9").length).toBeGreaterThanOrEqual(1);
    expect(within(stats).getByText("Customers")).toBeInTheDocument();
    expect(within(stats).getByText("Pending managers")).toBeInTheDocument();
    expect(within(stats).getByText("Active stores")).toBeInTheDocument();
    expect(within(stats).getByText("Active products")).toBeInTheDocument();
    expect(within(stats).getByText("Low stock")).toBeInTheDocument();
    expect(within(stats).getByText("Successful transactions")).toBeInTheDocument();

    const recent = screen.getByRole("region", { name: "Recent orders" });
    expect(within(recent).getByText("NB-20261228-0001")).toBeInTheDocument();
    expect(within(recent).getByText(/Ayesha Rahman/)).toBeInTheDocument();
    expect(within(recent).getByText("Pending")).toBeInTheDocument();
    expect(within(recent).getByText("Unpaid")).toBeInTheDocument();
    expect(within(recent).getByText("৳164")).toBeInTheDocument();

    const catalogue = screen.getByRole("region", { name: "Catalogue health" });
    expect(within(catalogue).getByText("35 / 40")).toBeInTheDocument();
    expect(within(catalogue).getByText("7 / 8")).toBeInTheDocument();

    const analyticsSection = screen.getByRole("region", { name: "Sales & order trends" });
    expect(await within(analyticsSection).findByText("Shonali Bazar")).toBeInTheDocument();
    expect(within(analyticsSection).getByText("৳750")).toBeInTheDocument();
    expect(within(analyticsSection).getByText("Fresh Tomatoes")).toBeInTheDocument();
    expect(within(analyticsSection).getByText("6 sold")).toBeInTheDocument();
    expect(
      within(analyticsSection).getByRole("img", { name: /Revenue per day for the last 14 days/ }),
    ).toBeInTheDocument();

    await userEvent.setup().selectOptions(
      screen.getByLabelText("Time range"),
      "30",
    );
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/admin/analytics?days=30",
        expect.objectContaining({ method: "GET", credentials: "include" }),
      );
    });
  });

  it("shows a retryable overview load error", async () => {
    const user = userEvent.setup();
    let overviewCalls = 0;
    stubFetch((url, init) => {
      if (url === "/api/admin/overview" && init.method === "GET") {
        overviewCalls += 1;
        if (overviewCalls === 1) {
          return errorEnvelope(500, "INTERNAL_ERROR", "Overview database is down.");
        }
        return okEnvelope({ overview: makeAdminOverview() });
      }
      if (url.startsWith("/api/admin/analytics") && init.method === "GET") {
        return okEnvelope({ analytics: makeAdminAnalytics() });
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    renderWithProviders(<AdminOverviewView />, { user: admin });

    expect(
      await screen.findByRole("heading", { name: "We couldn't load the platform overview." }),
    ).toBeInTheDocument();
    expect(screen.getByText("Overview database is down.")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(
      await screen.findByRole("region", { name: "Platform statistics" }),
    ).toBeInTheDocument();
    expect(overviewCalls).toBe(2);
  });
});
