import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ManagerStoreView } from "@/features/manager/components/manager-store-view";
import { formatBDT } from "@/lib/format";
import {
  makeManagerProduct,
  makeManagerStore,
  makeManagerUser,
} from "../../fixtures/manager";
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
  usePathname: () => "/manager/store",
}));

const manager = makeManagerUser();

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function defaultHandler(overrides: {
  store?: ReturnType<typeof makeManagerStore>;
  products?: ReturnType<typeof makeManagerProduct>[];
  meta?: { page: number; limit: number; total: number; totalPages: number };
  onStorePatch?: (body: unknown) => FakeResponse;
  onInventoryPatch?: (body: unknown) => FakeResponse;
  onDelete?: (productId: string) => FakeResponse;
} = {}) {
  const store = overrides.store ?? makeManagerStore();
  let products = overrides.products ?? [makeManagerProduct()];
  const meta = overrides.meta ?? {
    page: 1,
    limit: 12,
    total: products.length,
    totalPages: 1,
  };

  return stubFetch((url, init) => {
    if (url === "/api/manager/store" && init.method === "GET") {
      return okEnvelope({ store });
    }
    if (url === "/api/manager/store" && init.method === "PATCH") {
      return overrides.onStorePatch?.(requestBody(init)) ?? okEnvelope({ store });
    }
    if (url.startsWith("/api/manager/products?") && init.method === "GET") {
      return okEnvelope({ products }, { meta });
    }
    if (url.endsWith("/inventory") && init.method === "PATCH") {
      return (
        overrides.onInventoryPatch?.(requestBody(init)) ??
        okEnvelope({ product: makeManagerProduct({ stock: 0, lowStockThreshold: 5 }) })
      );
    }
    if (url.startsWith("/api/manager/products/") && init.method === "DELETE") {
      const productId = decodeURIComponent(url.slice("/api/manager/products/".length));
      if (overrides.onDelete) return overrides.onDelete(productId);
      products = products.filter((product) => product.id !== productId);
      return okEnvelope({ deleted: true, productId });
    }
    return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
  });
}

describe("ManagerStoreView", () => {
  it("shows a loading skeleton while the store loads", () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise(() => {})),
    );
    renderWithProviders(<ManagerStoreView />, { user: manager });

    expect(document.querySelector('[aria-label="Loading manager workspace"]')).not.toBeNull();
  });

  it("directs expired sessions to login preserving /manager/store", async () => {
    stubFetch(() => errorEnvelope(401, "UNAUTHENTICATED", "Authentication required."));
    renderWithProviders(<ManagerStoreView />, { user: manager });

    expect(
      await screen.findByRole("heading", { name: "Please sign in to manage your store." }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Log in" })).toHaveAttribute(
      "href",
      "/login?next=%2Fmanager%2Fstore",
    );
  });

  it("explains when no store is assigned to the manager", async () => {
    stubFetch(() =>
      errorEnvelope(404, "MANAGER_STORE_NOT_FOUND", "No store is assigned to your account."),
    );
    renderWithProviders(<ManagerStoreView />, { user: manager });

    expect(await screen.findByRole("heading", { name: "No store assigned yet" })).toBeInTheDocument();
    expect(screen.getByText("Store assignment pending")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "View profile" })).toHaveAttribute(
      "href",
      "/manager/profile",
    );
  });

  it("shows a retryable store load error", async () => {
    const user = userEvent.setup();
    let storeCalls = 0;
    stubFetch((url) => {
      if (url === "/api/manager/store") {
        storeCalls += 1;
        if (storeCalls === 1) {
          return errorEnvelope(500, "INTERNAL_ERROR", "Store database is down.");
        }
        return okEnvelope({ store: makeManagerStore() });
      }
      if (url.startsWith("/api/manager/products?")) {
        return okEnvelope(
          { products: [] },
          { meta: { page: 1, limit: 12, total: 0, totalPages: 0 } },
        );
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    renderWithProviders(<ManagerStoreView />, { user: manager });

    expect(
      await screen.findByRole("heading", { name: "We couldn't load your store." }),
    ).toBeInTheDocument();
    expect(screen.getByText("Store database is down.")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByRole("heading", { name: "Store details" })).toBeInTheDocument();
    expect(storeCalls).toBe(2);
  });

  it("renders store details, stats and product cards with badges and actions", async () => {
    const product = makeManagerProduct();
    const lowStockProduct = makeManagerProduct({
      id: "product-2",
      name: "Organic Honey",
      slug: "organic-honey",
      regularPrice: 85000,
      discountedPrice: null,
      stock: 3,
      lowStockThreshold: 10,
      lowStock: true,
      images: [],
      category: { id: "cat-2", name: "Pantry", slug: "pantry" },
      unit: "500 g",
    });
    defaultHandler({
      products: [product, lowStockProduct],
      store: makeManagerStore({
        productCount: 12,
        activeProductCount: 8,
        lowStockCount: 2,
        outOfStockCount: 1,
        isActive: false,
        description: null,
        openingHours: null,
        logoUrl: null,
      }),
    });

    renderWithProviders(<ManagerStoreView />, { user: manager });

    expect(await screen.findByRole("heading", { name: "Fresh Tomatoes" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Store details" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "My store" })).toBeInTheDocument();

    const details = screen
      .getByRole("heading", { name: "Store details" })
      .closest("section") as HTMLElement;
    const detailsScope = within(details);
    expect(detailsScope.getByText("Inactive")).toBeInTheDocument();
    expect(detailsScope.getByRole("link", { name: "View public page" })).toHaveAttribute(
      "href",
      "/stores/shonali-bazar",
    );
    const expectStat = (label: string, value: string) => {
      const term = detailsScope.getByText(label, { selector: "dt" });
      expect(term.nextElementSibling).toHaveTextContent(value);
    };
    expectStat("Products", "12");
    expectStat("Active", "8");
    expectStat("Low stock", "2");
    expectStat("Out of stock", "1");
    expect(screen.getByLabelText("Store name")).toHaveValue("Shonali Bazar");
    expect(screen.getByLabelText("Store phone")).toHaveValue("+880 1711-000103");
    expect(screen.getByLabelText("Store address")).toHaveValue(
      "House 12, Road 5, Dhanmondi, Dhaka",
    );

    const firstCard = screen
      .getByRole("heading", { name: "Fresh Tomatoes" })
      .closest("article") as HTMLElement;
    const firstScope = within(firstCard);
    expect(firstScope.getByText("In stock")).toBeInTheDocument();
    expect(firstScope.getByText("Vegetables · 1 kg")).toBeInTheDocument();
    expect(firstScope.getByText(formatBDT(5200))).toBeInTheDocument();
    expect(firstScope.getByText(formatBDT(6000)).tagName).toBe("DEL");
    expect(firstScope.getByText("-13%")).toBeInTheDocument();
    expect(firstScope.getByText("Stock 40 · Low-stock alert at 10")).toBeInTheDocument();
    expect(firstScope.getByRole("link", { name: "Edit Fresh Tomatoes" })).toHaveAttribute(
      "href",
      "/manager/products/product-1/edit",
    );
    expect(firstScope.getByRole("button", { name: "Delete Fresh Tomatoes" })).toBeInTheDocument();
    expect(firstScope.getByLabelText("Stock for Fresh Tomatoes")).toHaveValue("40");
    expect(firstScope.getByLabelText("Low-stock threshold for Fresh Tomatoes")).toHaveValue("10");

    const secondCard = screen
      .getByRole("heading", { name: "Organic Honey" })
      .closest("article") as HTMLElement;
    const secondScope = within(secondCard);
    expect(secondScope.getByText("Low stock")).toBeInTheDocument();
    expect(secondScope.getByText(formatBDT(85000))).toBeInTheDocument();
    expect(secondScope.queryByText(/-%$/)).not.toBeInTheDocument();
  });

  it("updates store details, sending null for blank optional fields", async () => {
    const user = userEvent.setup();
    const updateBodies: unknown[] = [];
    const updatedStore = makeManagerStore({
      name: "Shonali Bazar Express",
      description: null,
      openingHours: null,
      phone: "+880 1711-000999",
      logoUrl: "https://example.com/logo.png",
      coverUrl: null,
    });
    defaultHandler({
      onStorePatch: (body) => {
        updateBodies.push(body);
        return okEnvelope({ store: updatedStore });
      },
    });

    renderWithProviders(<ManagerStoreView />, { user: manager });

    const nameInput = await screen.findByLabelText("Store name");
    await user.clear(nameInput);
    await user.type(nameInput, "  Shonali Bazar Express  ");

    const phoneInput = screen.getByLabelText("Store phone");
    await user.clear(phoneInput);
    await user.type(phoneInput, "+880 1711-000999");

    const description = screen.getByLabelText(/Description/);
    await user.clear(description);
    const hours = screen.getByLabelText(/Opening hours/);
    await user.clear(hours);
    await user.type(screen.getByLabelText(/Logo URL/), " https://example.com/logo.png ");

    await user.click(screen.getByRole("button", { name: "Save store details" }));

    expect(await screen.findByText("Store details updated.")).toBeInTheDocument();
    expect(updateBodies).toEqual([
      {
        name: "Shonali Bazar Express",
        description: null,
        logoUrl: "https://example.com/logo.png",
        coverUrl: null,
        address: "House 12, Road 5, Dhanmondi, Dhaka",
        phone: "+880 1711-000999",
        openingHours: null,
      },
    ]);
    expect(toast.success).toHaveBeenCalledWith("Store details updated.");
  });

  it("validates store details client-side before sending a PATCH", async () => {
    const user = userEvent.setup();
    const fetchMock = defaultHandler();

    renderWithProviders(<ManagerStoreView />, { user: manager });

    const nameInput = await screen.findByLabelText("Store name");
    await user.clear(nameInput);
    await user.type(nameInput, "A");
    const addressInput = screen.getByLabelText("Store address");
    await user.clear(addressInput);
    await user.type(addressInput, "abc");
    const phoneInput = screen.getByLabelText("Store phone");
    await user.clear(phoneInput);
    await user.type(phoneInput, "123");
    await user.type(screen.getByLabelText(/Logo URL/), "ftp://example.com/logo.png");

    await user.click(screen.getByRole("button", { name: "Save store details" }));

    expect(
      await screen.findByText("Store name must be at least 2 characters."),
    ).toBeInTheDocument();
    expect(screen.getByText("Store address must be at least 5 characters.")).toBeInTheDocument();
    expect(screen.getByText("Enter a valid phone number.")).toBeInTheDocument();
    expect(screen.getByText("Enter a valid http(s) URL.")).toBeInTheDocument();
    expect(fetchMock.mock.calls.some(([, init]) => init?.method === "PATCH")).toBe(false);
  });

  it("shows a server error when saving store details fails", async () => {
    const user = userEvent.setup();
    defaultHandler({
      onStorePatch: () =>
        errorEnvelope(422, "VALIDATION_ERROR", "Store name is already in use."),
    });

    renderWithProviders(<ManagerStoreView />, { user: manager });

    await screen.findByLabelText("Store name");
    await user.click(screen.getByRole("button", { name: "Save store details" }));

    expect(await screen.findByText("Store name is already in use.")).toBeInTheDocument();
    expect(toast.success).not.toHaveBeenCalled();
  });

  it("filters products by search, status and sort, clears filters and paginates", async () => {
    const user = userEvent.setup();
    const productUrls: string[] = [];
    const products = [makeManagerProduct()];
    stubFetch((url) => {
      if (url === "/api/manager/store") return okEnvelope({ store: makeManagerStore() });
      if (url.startsWith("/api/manager/products?")) {
        productUrls.push(url);
        const params = new URLSearchParams(url.split("?")[1]);
        return okEnvelope(
          { products },
          { meta: { page: Number(params.get("page") ?? 1), limit: 12, total: 25, totalPages: 2 } },
        );
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    renderWithProviders(<ManagerStoreView />, { user: manager });

    await screen.findByRole("heading", { name: "Fresh Tomatoes" });
    expect(productUrls).toEqual(["/api/manager/products?page=1&limit=12"]);

    const filters = screen.getByRole("form", { name: "Product filters" });
    const filtersScope = within(filters);

    await user.type(filtersScope.getByLabelText("Search products"), "  tomato ");
    await user.selectOptions(filtersScope.getByLabelText("Status"), "low_stock");
    await user.selectOptions(filtersScope.getByLabelText("Sort by"), "price_asc");
    await user.click(filtersScope.getByRole("button", { name: "Search" }));

    await waitFor(() => {
      expect(productUrls).toContainEqual(
        "/api/manager/products?page=1&limit=12&q=tomato&status=low_stock&sort=price_asc",
      );
    });

    await user.click(filtersScope.getByRole("button", { name: "Clear filters" }));

    await waitFor(() => {
      expect(productUrls[productUrls.length - 1]).toBe(
        "/api/manager/products?page=1&limit=12",
      );
    });
    expect(filtersScope.getByLabelText("Search products")).toHaveValue("");
    expect(filtersScope.getByLabelText("Status")).toHaveValue("all");
    expect(filtersScope.getByLabelText("Sort by")).toHaveValue("newest");

    const pagination = screen.getByRole("navigation", { name: "Products pagination" });
    expect(within(pagination).getByText("Page 1 of 2 · 25 products")).toBeInTheDocument();
    expect(within(pagination).getByRole("button", { name: "Previous" })).toBeDisabled();

    await user.click(within(pagination).getByRole("button", { name: "Next" }));

    await waitFor(() => {
      expect(productUrls[productUrls.length - 1]).toBe(
        "/api/manager/products?page=2&limit=12",
      );
    });
    expect(await within(pagination).findByText("Page 2 of 2 · 25 products")).toBeInTheDocument();
    expect(within(pagination).getByRole("button", { name: "Next" })).toBeDisabled();
  });

  it("shows no-match empty state with clear filters when filters return nothing", async () => {
    const user = userEvent.setup();
    const productUrls: string[] = [];
    stubFetch((url) => {
      if (url === "/api/manager/store") return okEnvelope({ store: makeManagerStore() });
      if (url.startsWith("/api/manager/products?")) {
        productUrls.push(url);
        return okEnvelope(
          { products: [] },
          { meta: { page: 1, limit: 12, total: 0, totalPages: 0 } },
        );
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    renderWithProviders(<ManagerStoreView />, { user: manager });

    expect(
      await screen.findByRole("heading", { name: "Your store has no products yet." }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: "Add product" }).length).toBeGreaterThan(0);

    const filters = screen.getByRole("form", { name: "Product filters" });
    await user.type(within(filters).getByLabelText("Search products"), "zzz");
    await user.click(within(filters).getByRole("button", { name: "Search" }));

    expect(
      await screen.findByRole("heading", { name: "No products match these filters." }),
    ).toBeInTheDocument();
    expect(productUrls[productUrls.length - 1]).toBe(
      "/api/manager/products?page=1&limit=12&q=zzz",
    );

    await user.click(screen.getAllByRole("button", { name: "Clear filters" })[0]!);

    await waitFor(() => {
      expect(productUrls[productUrls.length - 1]).toBe(
        "/api/manager/products?page=1&limit=12",
      );
    });
  });

  it("validates and saves inventory updates with a toast", async () => {
    const user = userEvent.setup();
    const inventoryBodies: unknown[] = [];
    defaultHandler({
      onInventoryPatch: (body) => {
        inventoryBodies.push(body);
        return okEnvelope({
          product: makeManagerProduct({ stock: 0, lowStockThreshold: 5 }),
        });
      },
    });

    renderWithProviders(<ManagerStoreView />, { user: manager });

    const card = (await screen.findByRole("heading", { name: "Fresh Tomatoes" })).closest(
      "article",
    ) as HTMLElement;
    const scope = within(card);
    const stockInput = scope.getByLabelText("Stock for Fresh Tomatoes");
    const thresholdInput = scope.getByLabelText("Low-stock threshold for Fresh Tomatoes");

    await user.clear(stockInput);
    await user.type(stockInput, "abc");
    await user.click(scope.getByRole("button", { name: "Save stock" }));
    expect(
      await scope.findByText("Stock must be a whole number between 0 and 1,000,000."),
    ).toBeInTheDocument();
    expect(inventoryBodies).toHaveLength(0);

    await user.clear(stockInput);
    await user.type(stockInput, "0");
    await user.clear(thresholdInput);
    await user.type(thresholdInput, "x");
    await user.clear(stockInput);
    await user.type(stockInput, "12");
    await user.clear(thresholdInput);
    await user.type(thresholdInput, "100001");
    await user.click(scope.getByRole("button", { name: "Save stock" }));
    expect(
      await scope.findByText("Low-stock threshold must be a whole number between 0 and 100,000."),
    ).toBeInTheDocument();
    expect(inventoryBodies).toHaveLength(0);

    await user.clear(stockInput);
    await user.type(stockInput, "0");
    await user.clear(thresholdInput);
    await user.type(thresholdInput, "5");
    await user.click(scope.getByRole("button", { name: "Save stock" }));

    await waitFor(() => {
      expect(inventoryBodies).toEqual([{ stock: 0, lowStockThreshold: 5 }]);
    });
    expect(toast.success).toHaveBeenCalledWith("Inventory updated for Fresh Tomatoes.");
  });

  it("shows an error when saving inventory fails", async () => {
    const user = userEvent.setup();
    defaultHandler({
      onInventoryPatch: () => errorEnvelope(500, "INTERNAL_ERROR", "Inventory write failed."),
    });

    renderWithProviders(<ManagerStoreView />, { user: manager });

    const card = (await screen.findByRole("heading", { name: "Fresh Tomatoes" })).closest(
      "article",
    ) as HTMLElement;
    await user.click(within(card).getByRole("button", { name: "Save stock" }));

    expect(await within(card).findByText("Inventory write failed.")).toBeInTheDocument();
  });

  it("asks for confirmation before deleting a product and removes it on confirm", async () => {
    const user = userEvent.setup();
    const fetchMock = defaultHandler();

    renderWithProviders(<ManagerStoreView />, { user: manager });

    const card = (await screen.findByRole("heading", { name: "Fresh Tomatoes" })).closest(
      "article",
    ) as HTMLElement;
    const scope = within(card);

    await user.click(scope.getByRole("button", { name: "Delete Fresh Tomatoes" }));
    const confirmGroup = scope.getByRole("group", { name: "Confirm delete Fresh Tomatoes" });
    expect(within(confirmGroup).getByText("Delete Fresh Tomatoes?")).toBeInTheDocument();

    await user.click(within(confirmGroup).getByRole("button", { name: "Keep product" }));
    expect(scope.queryByRole("group", { name: "Confirm delete Fresh Tomatoes" })).toBeNull();
    expect(fetchMock.mock.calls.some(([, init]) => init?.method === "DELETE")).toBe(false);

    await user.click(scope.getByRole("button", { name: "Delete Fresh Tomatoes" }));
    await user.click(
      within(
        scope.getByRole("group", { name: "Confirm delete Fresh Tomatoes" }),
      ).getByRole("button", { name: "Yes, delete product" }),
    );

    await waitFor(() => {
      const deleteCall = fetchMock.mock.calls.find(([, init]) => init?.method === "DELETE");
      expect(deleteCall?.[0]).toBe("/api/manager/products/product-1");
    });
    expect(toast.success).toHaveBeenCalledWith("Product deleted.");

    expect(
      await screen.findByRole("heading", { name: "Your store has no products yet." }),
    ).toBeInTheDocument();
  });

  it("shows a delete error inside the confirmation panel", async () => {
    const user = userEvent.setup();
    defaultHandler({
      onDelete: () => errorEnvelope(500, "INTERNAL_ERROR", "Could not delete product."),
    });

    renderWithProviders(<ManagerStoreView />, { user: manager });

    const card = (await screen.findByRole("heading", { name: "Fresh Tomatoes" })).closest(
      "article",
    ) as HTMLElement;
    const scope = within(card);
    await user.click(scope.getByRole("button", { name: "Delete Fresh Tomatoes" }));
    const confirmGroup = scope.getByRole("group", { name: "Confirm delete Fresh Tomatoes" });
    await user.click(
      within(confirmGroup).getByRole("button", { name: "Yes, delete product" }),
    );

    expect(await within(confirmGroup).findByText("Could not delete product.")).toBeInTheDocument();
    expect(toast.success).not.toHaveBeenCalledWith("Product deleted.");
  });

  it("shows a retryable products error and a session-expired products card", async () => {
    const user = userEvent.setup();
    let productCalls = 0;
    stubFetch((url) => {
      if (url === "/api/manager/store") return okEnvelope({ store: makeManagerStore() });
      if (url.startsWith("/api/manager/products?")) {
        productCalls += 1;
        if (productCalls === 1) {
          return errorEnvelope(500, "INTERNAL_ERROR", "Products database is down.");
        }
        return okEnvelope(
          { products: [makeManagerProduct()] },
          { meta: { page: 1, limit: 12, total: 1, totalPages: 1 } },
        );
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    const { unmount } = renderWithProviders(<ManagerStoreView />, { user: manager });

    expect(
      await screen.findByRole("heading", { name: "We couldn't load your products." }),
    ).toBeInTheDocument();
    expect(screen.getByText("Products database is down.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("heading", { name: "Fresh Tomatoes" })).toBeInTheDocument();
    expect(productCalls).toBe(2);
    unmount();

    stubFetch((url) => {
      if (url === "/api/manager/store") return okEnvelope({ store: makeManagerStore() });
      if (url.startsWith("/api/manager/products?")) {
        return errorEnvelope(401, "UNAUTHENTICATED", "Authentication required.");
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    renderWithProviders(<ManagerStoreView />, { user: manager });

    expect(
      await screen.findByRole("heading", { name: "Please sign in again." }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Log in" })).toHaveAttribute(
      "href",
      "/login?next=%2Fmanager%2Fstore",
    );
  });
});
