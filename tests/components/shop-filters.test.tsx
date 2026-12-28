import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ShopFilters } from "@/features/shop/shop-filters";
import type { ShopParams } from "@/lib/shop-params";

const nav = vi.hoisted(() => ({
  push: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: nav.push }),
}));

const categories = [
  { slug: "fresh-vegetables", name: "Fresh Vegetables" },
  { slug: "rice-grains", name: "Rice & Grains" },
];

const stores = [{ slug: "shonali-bazar", name: "Shonali Bazar" }];

const defaults: ShopParams = {
  inStock: false,
  discounted: false,
  sort: "relevance",
  page: 1,
};

function renderFilters(params: Partial<ShopParams> = {}) {
  return render(
    <ShopFilters params={{ ...defaults, ...params }} categories={categories} stores={stores} />,
  );
}

/** The label text is also the search form's accessible name, so target the input. */
function searchInput() {
  return screen.getByLabelText("Search products", { selector: "input" });
}

function lastPush() {
  return nav.push.mock.calls.at(-1);
}

beforeEach(() => {
  nav.push.mockReset();
});

describe("ShopFilters", () => {
  it("renders labelled filter controls with all options", () => {
    renderFilters();

    expect(screen.getByRole("heading", { name: "Refine your shop" })).toBeInTheDocument();
    expect(screen.getByRole("search", { name: "Search products" })).toBeInTheDocument();
    expect(searchInput()).toHaveValue("");

    const category = screen.getByLabelText("Category");
    expect(within(category).getAllByRole("option").map((option) => option.textContent)).toEqual([
      "All categories",
      "Fresh Vegetables",
      "Rice & Grains",
    ]);
    expect(category).toHaveValue("");

    const store = screen.getByLabelText("Store");
    expect(within(store).getAllByRole("option").map((option) => option.textContent)).toEqual([
      "All stores",
      "Shonali Bazar",
    ]);
    expect(store).toHaveValue("");

    const sort = screen.getByLabelText("Sort by");
    expect(sort).toHaveValue("relevance");
    expect(within(sort).getAllByRole("option")).toHaveLength(7);

    expect(screen.getByLabelText("In stock only")).not.toBeChecked();
    expect(screen.getByLabelText("On offer")).not.toBeChecked();
    expect(screen.getByLabelText("Min price (৳)")).toHaveValue(null);
    expect(screen.getByLabelText("Max price (৳)")).toHaveValue(null);
    expect(screen.getByRole("button", { name: "Apply price range" })).toBeInTheDocument();
    expect(screen.queryByText("Active filters")).not.toBeInTheDocument();
  });

  it("pushes URL updates without scrolling for select, checkbox and sort changes", async () => {
    const user = userEvent.setup();
    renderFilters();

    await user.selectOptions(screen.getByLabelText("Category"), "fresh-vegetables");
    await waitFor(() =>
      expect(nav.push).toHaveBeenLastCalledWith("/shop?category=fresh-vegetables", {
        scroll: false,
      }),
    );

    await user.selectOptions(screen.getByLabelText("Store"), "shonali-bazar");
    await waitFor(() =>
      expect(nav.push).toHaveBeenLastCalledWith(
        "/shop?category=fresh-vegetables&store=shonali-bazar",
        { scroll: false },
      ),
    );

    await user.click(screen.getByLabelText("In stock only"));
    await waitFor(() =>
      expect(nav.push).toHaveBeenLastCalledWith(
        "/shop?category=fresh-vegetables&store=shonali-bazar&inStock=1",
        { scroll: false },
      ),
    );

    await user.click(screen.getByLabelText("On offer"));
    await waitFor(() => expect(screen.getByLabelText("On offer")).toBeChecked());
    await waitFor(() =>
      expect(lastPush()).toEqual([
        "/shop?category=fresh-vegetables&store=shonali-bazar&inStock=1&discounted=1",
        { scroll: false },
      ]),
    );

    await user.selectOptions(screen.getByLabelText("Sort by"), "price_asc");
    await waitFor(() =>
      expect(lastPush()).toEqual([
        "/shop?category=fresh-vegetables&store=shonali-bazar&inStock=1&discounted=1&sort=price_asc",
        { scroll: false },
      ]),
    );

    // Unchecking removes the flag, and clearing a select removes its param.
    await user.click(screen.getByLabelText("In stock only"));
    await waitFor(() =>
      expect(lastPush()).toEqual([
        "/shop?category=fresh-vegetables&store=shonali-bazar&discounted=1&sort=price_asc",
        { scroll: false },
      ]),
    );

    await user.selectOptions(screen.getByLabelText("Category"), "");
    await waitFor(() =>
      expect(lastPush()).toEqual([
        "/shop?store=shonali-bazar&discounted=1&sort=price_asc",
        { scroll: false },
      ]),
    );
  });

  it("keeps active filters when searching, trims whitespace and removes blank queries", async () => {
    const user = userEvent.setup();
    renderFilters({ category: "rice-grains", page: 3 });

    const search = searchInput();
    await user.type(search, "  basmati rice  ");
    await user.click(screen.getByRole("button", { name: "Search" }));

    await waitFor(() =>
      expect(lastPush()).toEqual(["/shop?q=basmati+rice&category=rice-grains", { scroll: false }]),
    );

    await user.clear(search);
    await user.click(screen.getByRole("button", { name: "Search" }));
    await waitFor(() =>
      expect(lastPush()).toEqual(["/shop?category=rice-grains", { scroll: false }]),
    );
  });

  it("rejects overlong search terms inline without navigating", async () => {
    const user = userEvent.setup();
    renderFilters();

    const search = searchInput();
    // Bypass the input's maxLength to exercise the submit guard.
    fireEvent.change(search, { target: { value: "x".repeat(101) } });
    await user.click(screen.getByRole("button", { name: "Search" }));

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Keep your search to 100 characters or fewer.",
    );
    expect(search).toHaveAttribute("aria-invalid", "true");
    expect(search).toHaveAttribute("aria-describedby", "shop-search-error");
    expect(nav.push).not.toHaveBeenCalled();
  });

  it("validates price inputs inline before pushing whole-taka bounds", async () => {
    const user = userEvent.setup();
    renderFilters();

    const min = screen.getByLabelText("Min price (৳)");
    const max = screen.getByLabelText("Max price (৳)");
    const apply = screen.getByRole("button", { name: "Apply price range" });

    fireEvent.change(min, { target: { value: "10.5" } });
    await user.click(apply);
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Enter a minimum price in whole taka between ৳0 and ৳1,000,000.",
    );
    expect(min).toHaveAttribute("aria-invalid", "true");
    expect(max).toHaveAttribute("aria-invalid", "true");
    expect(nav.push).not.toHaveBeenCalled();

    fireEvent.change(min, { target: { value: "500" } });
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    fireEvent.change(max, { target: { value: "1000001" } });
    await user.click(apply);
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Enter a maximum price in whole taka between ৳0 and ৳1,000,000.",
    );
    expect(nav.push).not.toHaveBeenCalled();

    fireEvent.change(max, { target: { value: "100" } });
    await user.click(apply);
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Minimum price can't be more than maximum price.",
    );
    expect(nav.push).not.toHaveBeenCalled();

    fireEvent.change(max, { target: { value: "800" } });
    await user.click(apply);
    await waitFor(() =>
      expect(lastPush()).toEqual(["/shop?minPrice=500&maxPrice=800", { scroll: false }]),
    );
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("accepts a single-sided price bound and clears both when emptied", async () => {
    const user = userEvent.setup();
    const { unmount } = renderFilters();

    fireEvent.change(screen.getByLabelText("Min price (৳)"), { target: { value: "0" } });
    await user.click(screen.getByRole("button", { name: "Apply price range" }));
    await waitFor(() => expect(lastPush()).toEqual(["/shop?minPrice=0", { scroll: false }]));

    unmount();
    nav.push.mockReset();

    renderFilters({ minPrice: 50, maxPrice: 500 });
    expect(screen.getByLabelText("Min price (৳)")).toHaveValue(50);
    expect(screen.getByLabelText("Max price (৳)")).toHaveValue(500);
    await user.clear(screen.getByLabelText("Min price (৳)"));
    await user.clear(screen.getByLabelText("Max price (৳)"));
    await user.click(screen.getByRole("button", { name: "Apply price range" }));
    await waitFor(() => expect(lastPush()).toEqual(["/shop", { scroll: false }]));
  });

  it("renders removable active-filter chips and a clear-all link", () => {
    renderFilters({
      q: "rice",
      category: "fresh-vegetables",
      store: "shonali-bazar",
      minPrice: 50,
      maxPrice: 500,
      inStock: true,
      discounted: true,
      sort: "price_asc",
      page: 2,
    });

    expect(screen.getByText("Active filters")).toBeInTheDocument();
    const list = screen.getByRole("list", { name: "Active filters" });
    const chips = within(list).getAllByRole("link");

    expect(chips.map((chip) => chip.getAttribute("aria-label"))).toEqual([
      "Remove filter: Search: “rice”",
      "Remove filter: Category: Fresh Vegetables",
      "Remove filter: Store: Shonali Bazar",
      "Remove filter: Min: ৳50",
      "Remove filter: Max: ৳500",
      "Remove filter: In stock only",
      "Remove filter: On offer",
    ]);

    expect(
      within(list).getByRole("link", { name: "Remove filter: Search: “rice”" }),
    ).toHaveAttribute(
      "href",
      "/shop?category=fresh-vegetables&store=shonali-bazar&minPrice=50&maxPrice=500&inStock=1&discounted=1&sort=price_asc",
    );
    expect(
      within(list).getByRole("link", { name: "Remove filter: On offer" }),
    ).toHaveAttribute(
      "href",
      "/shop?q=rice&category=fresh-vegetables&store=shonali-bazar&minPrice=50&maxPrice=500&inStock=1&sort=price_asc",
    );

    expect(screen.getByRole("link", { name: "Clear all" })).toHaveAttribute("href", "/shop");
  });

  it("keeps fallback options for unknown category and store slugs", () => {
    renderFilters({ category: "seasonal-picks", store: "ghost-store" });

    expect(screen.getByLabelText("Category")).toHaveValue("seasonal-picks");
    expect(screen.getByLabelText("Store")).toHaveValue("ghost-store");
    expect(
      within(screen.getByLabelText("Category")).getByRole("option", { name: "seasonal-picks" }),
    ).toBeInTheDocument();
    expect(
      within(screen.getByLabelText("Store")).getByRole("option", { name: "ghost-store" }),
    ).toBeInTheDocument();

    const list = screen.getByRole("list", { name: "Active filters" });
    expect(
      within(list).getByRole("link", { name: "Remove filter: Category: seasonal-picks" }),
    ).toBeInTheDocument();
    expect(
      within(list).getByRole("link", { name: "Remove filter: Store: ghost-store" }),
    ).toBeInTheDocument();
  });

  it("shows no chips or clear-all link when only sort and page are set", () => {
    renderFilters({ sort: "price_desc", page: 2 });

    expect(screen.queryByText("Active filters")).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Clear all" })).not.toBeInTheDocument();
  });
});
