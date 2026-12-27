import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { SiteHeader } from "@/components/layout/site-header";
import { AuthProvider } from "@/providers/auth-provider";
import type { SessionUser } from "@/types/auth";

const nav = vi.hoisted(() => ({
  pathname: "/",
  push: vi.fn(),
  refresh: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => nav.pathname,
  useRouter: () => ({
    push: nav.push,
    refresh: nav.refresh,
    replace: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    prefetch: vi.fn(),
  }),
}));

const customer: SessionUser = {
  id: "user-1",
  name: "Ayesha Rahman",
  email: "ayesha@example.com",
  role: "customer",
  status: "active",
};

function renderHeader(user: SessionUser | null = null) {
  return render(
    <AuthProvider initialUser={user}>
      <SiteHeader />
    </AuthProvider>,
  );
}

describe("SiteHeader", () => {
  beforeEach(() => {
    nav.pathname = "/";
  });

  it("renders the brand link, announcement, primary nav and guest actions", () => {
    renderHeader();

    const banner = screen.getByRole("banner");
    expect(banner).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "NityoBazar home" })).toHaveAttribute("href", "/");
    // The announcement renders a compact and a wide variant; only one is visible per breakpoint.
    expect(
      screen.getAllByText(/free delivery on store orders over ৳1,500/i).length,
    ).toBeGreaterThanOrEqual(1);

    const primaryNav = screen.getByRole("navigation", { name: "Primary" });
    expect(within(primaryNav).getAllByRole("link").map((link) => link.textContent)).toEqual([
      "Home",
      "Shop",
    ]);

    expect(screen.getByRole("link", { name: "Log in" })).toHaveAttribute("href", "/login");
    expect(screen.getByRole("link", { name: "Create account" })).toHaveAttribute("href", "/register");
    expect(screen.queryByRole("link", { name: "Dashboard" })).not.toBeInTheDocument();
  });

  it("shows an honest zero cart count by default", () => {
    renderHeader();

    expect(screen.getByRole("link", { name: "Shopping cart, 0 items" })).toHaveAttribute("href", "/cart");
    expect(screen.getByTestId("cart-count")).toHaveTextContent("0");
  });

  it("marks only the active primary navigation item with aria-current", () => {
    nav.pathname = "/shop";
    renderHeader();

    const primaryNav = screen.getByRole("navigation", { name: "Primary" });
    expect(within(primaryNav).getByRole("link", { name: "Shop" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(within(primaryNav).getByRole("link", { name: "Home" })).not.toHaveAttribute(
      "aria-current",
    );
  });

  it.each([
    ["customer", "/dashboard"],
    ["manager", "/manager"],
    ["admin", "/admin"],
  ] as const)("adds a role-specific dashboard link for a %s", (role, expectedHref) => {
    renderHeader({ ...customer, role });

    const primaryNav = screen.getByRole("navigation", { name: "Primary" });
    expect(within(primaryNav).getByRole("link", { name: "Dashboard" })).toHaveAttribute(
      "href",
      expectedHref,
    );
    expect(screen.getByRole("button", { name: `Open account menu for ${customer.name}` })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Log in" })).not.toBeInTheDocument();
  });

  it("opens the account menu and signs the user out from it", async () => {
    const user = userEvent.setup();
    renderHeader({ ...customer, role: "admin" });

    await user.click(screen.getByRole("button", { name: `Open account menu for ${customer.name}` }));

    const menu = await screen.findByRole("menu");
    expect(within(menu).getByText(customer.name)).toBeInTheDocument();
    expect(within(menu).getByText(customer.email)).toBeInTheDocument();
    expect(within(menu).getByRole("menuitem", { name: "Dashboard" })).toHaveAttribute("href", "/admin");
    expect(within(menu).getByRole("menuitem", { name: "My profile" })).toHaveAttribute(
      "href",
      "/dashboard/profile",
    );

    await user.click(within(menu).getByRole("menuitem", { name: "Log out" }));

    await waitFor(() => {
      expect(screen.getByRole("link", { name: "Log in" })).toBeInTheDocument();
    });
    expect(nav.push).toHaveBeenCalledWith("/");
    expect(nav.refresh).toHaveBeenCalledTimes(1);
  });

  it("opens the mobile navigation drawer, lists guest links and closes with Escape", async () => {
    const user = userEvent.setup();
    renderHeader();

    const trigger = screen.getByRole("button", { name: "Open navigation menu" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");

    await user.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");

    const dialog = await screen.findByRole("dialog", { name: "NityoBazar navigation menu" });
    const mobileNav = within(dialog).getByRole("navigation", { name: "Mobile primary" });
    expect(within(mobileNav).getAllByRole("link").map((link) => link.textContent)).toEqual([
      "Home",
      "Shop",
    ]);
    expect(within(dialog).getByRole("link", { name: "Create account" })).toHaveAttribute("href", "/register");
    expect(within(dialog).getByRole("link", { name: "Log in" })).toHaveAttribute("href", "/login");
    expect(within(dialog).getByText(/free delivery on store orders over ৳1,500/i)).toBeInTheDocument();

    await user.keyboard("{Escape}");
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
  });

  it("shows account details in the mobile drawer and signs out from it", async () => {
    const user = userEvent.setup();
    renderHeader(customer);

    await user.click(screen.getByRole("button", { name: "Open navigation menu" }));
    const dialog = await screen.findByRole("dialog", { name: "NityoBazar navigation menu" });

    expect(within(dialog).getByText(customer.name)).toBeInTheDocument();
    expect(within(dialog).getByText(customer.email)).toBeInTheDocument();
    expect(within(dialog).getByRole("link", { name: "My profile" })).toHaveAttribute(
      "href",
      "/dashboard/profile",
    );
    const mobileNav = within(dialog).getByRole("navigation", { name: "Mobile primary" });
    expect(within(mobileNav).getByRole("link", { name: "Dashboard" })).toHaveAttribute(
      "href",
      "/dashboard",
    );

    await user.click(within(dialog).getByRole("button", { name: "Log out" }));

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(screen.getByRole("link", { name: "Log in" })).toBeInTheDocument();
    expect(nav.push).toHaveBeenCalledWith("/");
    expect(nav.refresh).toHaveBeenCalledTimes(1);
  });

  it("can close the mobile drawer with its close button", async () => {
    const user = userEvent.setup();
    renderHeader();

    await user.click(screen.getByRole("button", { name: "Open navigation menu" }));
    await screen.findByRole("dialog");

    await user.click(screen.getByRole("button", { name: "Close menu" }));
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
  });
});
