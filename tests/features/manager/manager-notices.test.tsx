import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { CustomerOnlyNotice } from "@/features/dashboard/components/customer-only-notice";
import { ManagerNav } from "@/features/manager/components/manager-nav";
import { ManagerOnlyNotice } from "@/features/manager/components/manager-only-notice";
import { makeManagerUser } from "../../fixtures/manager";
import { makeUser } from "../../fixtures/phase5";

const nav = vi.hoisted(() => ({ pathname: "/manager" }));

vi.mock("next/navigation", () => ({
  usePathname: () => nav.pathname,
}));

describe("ManagerOnlyNotice", () => {
  it("explains the customer-only restriction and links to the customer dashboard and profile", () => {
    const customer = makeUser();
    render(<ManagerOnlyNotice user={customer} />);

    expect(
      screen.getByRole("heading", {
        name: "This workspace is for NityoBazar store managers.",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText("Store managers only")).toBeInTheDocument();
    expect(screen.getByText(/You're signed in as a customer \(ayesha@example\.com\)/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Go to my dashboard" })).toHaveAttribute(
      "href",
      "/dashboard",
    );
    expect(screen.getByRole("link", { name: "Manage your profile" })).toHaveAttribute(
      "href",
      "/dashboard/profile",
    );
  });

  it("points administrators to the admin dashboard", () => {
    const admin = makeUser({ role: "admin", email: "admin@example.com" });
    render(<ManagerOnlyNotice user={admin} />);

    expect(screen.getByText(/You're signed in as a administrator \(admin@example\.com\)/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Go to my dashboard" })).toHaveAttribute(
      "href",
      "/admin",
    );
  });
});

describe("CustomerOnlyNotice", () => {
  it("offers managers a link to the manager workspace", () => {
    render(<CustomerOnlyNotice user={makeManagerUser()} />);

    expect(
      screen.getByRole("heading", { name: "This dashboard is for NityoBazar shoppers." }),
    ).toBeInTheDocument();
    expect(screen.getByText(/You're signed in as a store manager/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open manager workspace" })).toHaveAttribute(
      "href",
      "/manager",
    );
    expect(screen.getByRole("link", { name: "Manage your profile" })).toHaveAttribute(
      "href",
      "/dashboard/profile",
    );
    expect(screen.getByRole("link", { name: "Back to home" })).toHaveAttribute("href", "/");
    expect(
      screen.getByText(/Your store workspace is available from the button above/),
    ).toBeInTheDocument();
  });

  it("offers administrators a link to the admin workspace instead of the manager workspace", () => {
    render(<CustomerOnlyNotice user={makeUser({ role: "admin" })} />);

    expect(screen.getByText(/You're signed in as a administrator/)).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Open manager workspace" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open admin workspace" })).toHaveAttribute(
      "href",
      "/admin",
    );
    expect(
      screen.getByText(/Your administrator workspace is available from the button above/),
    ).toBeInTheDocument();
  });
});

describe("ManagerNav", () => {
  const tabs = [
    { label: "Overview", href: "/manager" },
    { label: "My store", href: "/manager/store" },
    { label: "Add product", href: "/manager/products/new" },
    { label: "Orders", href: "/manager/orders" },
    { label: "Profile", href: "/manager/profile" },
  ];

  it.each([
    ["/manager", "Overview"],
    ["/manager/store", "My store"],
    ["/manager/products/new", "Add product"],
    ["/manager/products/product-1/edit", "Add product"],
    ["/manager/orders", "Orders"],
    ["/manager/orders/order-1", "Orders"],
    ["/manager/profile", "Profile"],
  ])("marks the active tab for %s", (pathname, expectedLabel) => {
    nav.pathname = pathname;
    render(<ManagerNav />);

    const navScope = within(screen.getByRole("navigation", { name: "Manager workspace" }));
    expect(navScope.getAllByRole("link").map((link) => link.textContent)).toEqual(
      tabs.map((tab) => tab.label),
    );
    for (const tab of tabs) {
      const link = navScope.getByRole("link", { name: tab.label });
      expect(link).toHaveAttribute("href", tab.href);
      if (tab.label === expectedLabel) {
        expect(link).toHaveAttribute("aria-current", "page");
      } else {
        expect(link).not.toHaveAttribute("aria-current");
      }
    }
  });

  it("marks no tab active on an unrelated path", () => {
    nav.pathname = "/manager/unknown";
    render(<ManagerNav />);

    for (const link of within(screen.getByRole("navigation", { name: "Manager workspace" })).getAllByRole("link")) {
      expect(link).not.toHaveAttribute("aria-current");
    }
  });
});
