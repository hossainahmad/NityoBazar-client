import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SiteHeader } from "@/components/layout/site-header";
import { makeCart, makeUser } from "../fixtures/phase5";
import { errorEnvelope, okEnvelope, stubFetch } from "../helpers/fetch";
import { renderWithProviders } from "../helpers/render";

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

const customer = makeUser();

let fetchMock: ReturnType<typeof stubFetch>;

function renderHeader(user: ReturnType<typeof makeUser> | null = null) {
  return renderWithProviders(<SiteHeader />, { user });
}

beforeEach(() => {
  nav.pathname = "/";
  vi.clearAllMocks();
  fetchMock = stubFetch((url) => {
    if (url === "/api/cart") return okEnvelope({ cart: makeCart() });
    if (url === "/api/auth/logout") return okEnvelope({ loggedOut: true });
    return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("SiteHeader", () => {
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
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("shows a zero cart count for guests without calling the cart API", () => {
    renderHeader();

    expect(screen.getByRole("link", { name: "Shopping cart, 0 items" })).toHaveAttribute("href", "/cart");
    expect(screen.getByTestId("cart-count")).toHaveTextContent("0");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("shows the live server cart count for signed-in customers", async () => {
    renderHeader(customer);

    await waitFor(() => {
      expect(screen.getByRole("link", { name: "Shopping cart, 2 items" })).toHaveAttribute(
        "href",
        "/cart",
      );
    });
    expect(screen.getByTestId("cart-count")).toHaveTextContent("2");
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/cart",
      expect.objectContaining({ method: "GET", credentials: "include" }),
    );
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
    expect(
      screen.getByRole("button", {
        name: `AR ${customer.name}, open account menu`,
      }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Log in" })).not.toBeInTheDocument();
  });

  it("links managers to the manager workspace and manager profile from the account menu and drawer", async () => {
    const user = userEvent.setup();
    const manager = { ...customer, role: "manager" as const, name: "Karim Manager" };
    renderHeader(manager);

    await user.click(
      screen.getByRole("button", { name: `KM ${manager.name}, open account menu` }),
    );
    const menu = await screen.findByRole("menu");
    expect(within(menu).getByRole("menuitem", { name: "Dashboard" })).toHaveAttribute(
      "href",
      "/manager",
    );
    expect(within(menu).getByRole("menuitem", { name: "My profile" })).toHaveAttribute(
      "href",
      "/manager/profile",
    );

    await user.keyboard("{Escape}");
    await user.click(screen.getByRole("button", { name: "Open navigation menu" }));
    const dialog = await screen.findByRole("dialog", { name: "NityoBazar navigation menu" });
    expect(within(dialog).getByRole("link", { name: "My profile" })).toHaveAttribute(
      "href",
      "/manager/profile",
    );
    const mobileNav = within(dialog).getByRole("navigation", { name: "Mobile primary" });
    expect(within(mobileNav).getByRole("link", { name: "Dashboard" })).toHaveAttribute(
      "href",
      "/manager",
    );
  });

  it("opens the account menu and signs the user out from it", async () => {
    const user = userEvent.setup();
    renderHeader({ ...customer, role: "admin" });

    await user.click(
      screen.getByRole("button", { name: `AR ${customer.name}, open account menu` }),
    );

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
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/auth/logout",
      expect.objectContaining({ method: "POST", credentials: "include" }),
    );
    expect(nav.push).toHaveBeenCalledWith("/");
    expect(nav.refresh).toHaveBeenCalledTimes(1);
  });

  it("shows a loading placeholder while the session request is in flight", () => {
    // Unseeded header: AuthProvider fetches /api/auth/me, so status starts as loading.
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise(() => {})),
    );
    renderWithProviders(<SiteHeader />, { unseeded: true });
    expect(screen.queryByRole("link", { name: "Log in" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /open account menu/i })).not.toBeInTheDocument();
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
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/auth/logout",
      expect.objectContaining({ method: "POST" }),
    );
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
