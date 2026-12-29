import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  ManagerProductForm,
  parseBdtToPoisha,
  poishaToBdt,
} from "@/features/manager/components/manager-product-form";
import { makeManagerProduct, makeManagerStore, makeManagerUser } from "../../fixtures/manager";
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

const nav = vi.hoisted(() => ({
  pathname: "/manager/products/new",
  push: vi.fn(),
  replace: vi.fn(),
  refresh: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => nav.pathname,
  useRouter: () => ({
    push: nav.push,
    replace: nav.replace,
    refresh: nav.refresh,
    back: vi.fn(),
    forward: vi.fn(),
    prefetch: vi.fn(),
  }),
}));

const manager = makeManagerUser();

const categories = [
  { id: "cat-1", name: "Vegetables", slug: "vegetables" },
  { id: "cat-2", name: "Fruits", slug: "fruits" },
];

beforeEach(() => {
  vi.clearAllMocks();
  nav.pathname = "/manager/products/new";
});

afterEach(() => {
  vi.unstubAllGlobals();
});

type HandlerOverrides = {
  storeResponse?: () => FakeResponse;
  categoriesResponse?: () => FakeResponse;
  productResponse?: () => FakeResponse;
  onCreate?: (body: unknown) => FakeResponse;
  onUpdate?: (body: unknown) => FakeResponse;
  onUpload?: (init: RequestInit) => FakeResponse;
};

function defaultHandler(overrides: HandlerOverrides = {}) {
  const product = makeManagerProduct();
  return stubFetch((url, init) => {
    if (url === "/api/manager/store" && init.method === "GET") {
      return overrides.storeResponse?.() ?? okEnvelope({ store: makeManagerStore() });
    }
    if (url === "/api/categories" && init.method === "GET") {
      return overrides.categoriesResponse?.() ?? okEnvelope({ categories });
    }
    if (url === "/api/manager/products" && init.method === "POST") {
      return (
        overrides.onCreate?.(requestBody(init)) ??
        okEnvelope({ product }, { status: 201 })
      );
    }
    if (url === "/api/manager/products/product-1" && init.method === "GET") {
      return overrides.productResponse?.() ?? okEnvelope({ product });
    }
    if (url === "/api/manager/products/product-1" && init.method === "PATCH") {
      return (
        overrides.onUpdate?.(requestBody(init)) ?? okEnvelope({ product })
      );
    }
    if (url === "/api/uploads/image" && init.method === "POST") {
      return (
        overrides.onUpload?.(init) ??
        okEnvelope({ image: { url: "https://cdn.example.com/uploaded.png", publicId: "p/1" } })
      );
    }
    return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
  });
}

async function fillValidCreateForm(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText("Product name"), "Fresh Tomatoes");
  await user.selectOptions(screen.getByLabelText("Category"), "cat-1");
  await user.type(
    screen.getByLabelText("Description"),
    "Farm-fresh red tomatoes harvested daily.",
  );
  await user.type(screen.getByLabelText("Unit"), "1 kg");
  await user.type(screen.getByLabelText("Regular price (BDT)"), "120.50");
  await user.type(screen.getByLabelText(/Discounted price/), "99.50");
  await user.type(screen.getByLabelText(/Primary image URL/), "https://example.com/tomatoes.jpg");
  const stock = screen.getByLabelText("Stock quantity");
  await user.clear(stock);
  await user.type(stock, "40");
  const threshold = screen.getByLabelText("Low-stock threshold");
  await user.clear(threshold);
  await user.type(threshold, "10");
}

describe("BDT/poisha conversions", () => {
  it("parseBdtToPoisha converts valid BDT strings to integer poisha", () => {
    expect(parseBdtToPoisha("120")).toBe(12000);
    expect(parseBdtToPoisha("120.5")).toBe(12050);
    expect(parseBdtToPoisha("120.50")).toBe(12050);
    expect(parseBdtToPoisha(" 0.01 ")).toBe(1);
    expect(parseBdtToPoisha("0")).toBe(0);
    expect(parseBdtToPoisha("1000000")).toBe(100_000_000);
  });

  it("parseBdtToPoisha rejects malformed values", () => {
    for (const raw of ["", " ", "12.345", ".5", "12.", "-5", "1,200", "abc", "12.3.4", "12e3"]) {
      expect(parseBdtToPoisha(raw)).toBeNull();
    }
  });

  it("poishaToBdt formats poisha for editing", () => {
    expect(poishaToBdt(12000)).toBe("120");
    expect(poishaToBdt(12050)).toBe("120.50");
    expect(poishaToBdt(1)).toBe("0.01");
    expect(poishaToBdt(0)).toBe("0");
    expect(poishaToBdt(99)).toBe("0.99");
    expect(poishaToBdt(123456)).toBe("1234.56");
    expect(poishaToBdt(null)).toBe("");
    expect(poishaToBdt(undefined)).toBe("");
  });
});

describe("ManagerProductForm create mode", () => {
  it("shows a loading skeleton while store and categories load", () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise(() => {})),
    );
    renderWithProviders(<ManagerProductForm />, { user: manager });

    expect(document.querySelector('[aria-label="Loading product form"]')).not.toBeNull();
  });

  it("validates required create fields before posting", async () => {
    const user = userEvent.setup();
    const fetchMock = defaultHandler();

    renderWithProviders(<ManagerProductForm />, { user: manager });

    await screen.findByLabelText("Store");
    expect(screen.getByRole("heading", { name: "Add product" })).toBeInTheDocument();
    expect(screen.getByLabelText("Store")).toHaveValue("Shonali Bazar");
    expect(screen.getByLabelText("Store")).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "Add product" }));

    expect(
      await screen.findByText("Product name must be at least 2 characters."),
    ).toBeInTheDocument();
    expect(screen.getByText("Choose a category.")).toBeInTheDocument();
    expect(screen.getByText("Description must be at least 10 characters.")).toBeInTheDocument();
    expect(screen.getByText("Unit is required.")).toBeInTheDocument();
    expect(screen.getByText("Regular price is required.")).toBeInTheDocument();
    expect(fetchMock.mock.calls.some(([, init]) => init?.method === "POST")).toBe(false);
  });

  it("validates price ranges, discount ordering, stock and image URLs", async () => {
    const user = userEvent.setup();
    const fetchMock = defaultHandler();

    renderWithProviders(<ManagerProductForm />, { user: manager });

    await screen.findByLabelText("Product name");
    await user.type(screen.getByLabelText("Product name"), "A");
    await user.type(
      screen.getByLabelText("Description"),
      "short text",
    );
    await user.type(screen.getByLabelText("Unit"), "kg");
    await user.type(screen.getByLabelText("Regular price (BDT)"), "100");
    await user.type(screen.getByLabelText(/Discounted price/), "150");
    const stock = screen.getByLabelText("Stock quantity");
    await user.clear(stock);
    await user.type(stock, "1.5");
    const threshold = screen.getByLabelText("Low-stock threshold");
    await user.clear(threshold);
    await user.type(threshold, "-1");
    await user.type(screen.getByLabelText(/Primary image URL/), "ftp://example.com/a.jpg");

    await user.click(screen.getByRole("button", { name: "Add product" }));

    expect(
      await screen.findByText("Discounted price cannot be greater than the regular price."),
    ).toBeInTheDocument();
    expect(screen.getByText("Stock must be a whole number between 0 and 1,000,000.")).toBeInTheDocument();
    expect(
      screen.getByText("Low-stock threshold must be a whole number between 0 and 100,000."),
    ).toBeInTheDocument();
    expect(screen.getByText("Enter a valid http(s) image URL.")).toBeInTheDocument();
    expect(fetchMock.mock.calls.some(([, init]) => init?.method === "POST")).toBe(false);
  });

  it("creates a product with BDT converted to poisha, trims fields and navigates back", async () => {
    const user = userEvent.setup();
    const createBodies: unknown[] = [];
    const fetchMock = defaultHandler({
      onCreate: (body) => {
        createBodies.push(body);
        return okEnvelope({ product: makeManagerProduct() }, { status: 201 });
      },
    });

    renderWithProviders(<ManagerProductForm />, { user: manager });

    await screen.findByLabelText("Product name");
    await fillValidCreateForm(user);

    const nameInput = screen.getByLabelText("Product name");
    await user.clear(nameInput);
    await user.type(nameInput, "  Fresh Tomatoes  ");
    const unitInput = screen.getByLabelText("Unit");
    await user.clear(unitInput);
    await user.type(unitInput, " 1 kg ");
    const description = screen.getByLabelText("Description");
    await user.clear(description);
    await user.type(description, "  Farm-fresh red tomatoes harvested daily.  ");

    await user.click(screen.getByRole("button", { name: "Add product" }));

    await waitFor(() => {
      expect(createBodies).toHaveLength(1);
    });
    expect(createBodies[0]).toEqual({
      name: "Fresh Tomatoes",
      category: "cat-1",
      description: "Farm-fresh red tomatoes harvested daily.",
      unit: "1 kg",
      regularPrice: 12050,
      discountedPrice: 9950,
      stock: 40,
      lowStockThreshold: 10,
      images: ["https://example.com/tomatoes.jpg"],
      isActive: true,
    });
    const postCall = fetchMock.mock.calls.find(([, init]) => init?.method === "POST");
    expect(postCall?.[0]).toBe("/api/manager/products");
    expect(toast.success).toHaveBeenCalledWith("Product added.");
    expect(nav.push).toHaveBeenCalledWith("/manager/store");
  });

  it("sends null discounted price, empty images and inactive flag when left blank", async () => {
    const user = userEvent.setup();
    const createBodies: unknown[] = [];
    defaultHandler({
      onCreate: (body) => {
        createBodies.push(body);
        return okEnvelope({ product: makeManagerProduct() }, { status: 201 });
      },
    });

    renderWithProviders(<ManagerProductForm />, { user: manager });

    await screen.findByLabelText("Product name");
    await fillValidCreateForm(user);
    await user.clear(screen.getByLabelText(/Discounted price/));
    await user.clear(screen.getByLabelText(/Primary image URL/));
    await user.click(screen.getByLabelText(/Active \(visible in the storefront\)/));

    await user.click(screen.getByRole("button", { name: "Add product" }));

    await waitFor(() => {
      expect(createBodies).toHaveLength(1);
    });
    expect(createBodies[0]).toMatchObject({
      discountedPrice: null,
      images: [],
      isActive: false,
    });
  });

  it("surfaces server validation errors without navigating", async () => {
    const user = userEvent.setup();
    defaultHandler({
      onCreate: () =>
        errorEnvelope(422, "CATEGORY_INACTIVE", "Selected category is inactive."),
    });

    renderWithProviders(<ManagerProductForm />, { user: manager });

    await screen.findByLabelText("Product name");
    await fillValidCreateForm(user);
    await user.click(screen.getByRole("button", { name: "Add product" }));

    expect(
      await screen.findByText("Selected category is no longer available."),
    ).toBeInTheDocument();
    expect(nav.push).not.toHaveBeenCalled();
    expect(toast.success).not.toHaveBeenCalled();
  });

  it("uploads an image, fills the primary image URL and toasts", async () => {
    const user = userEvent.setup();
    const uploadBodies: FormData[] = [];
    const fetchMock = defaultHandler({
      onUpload: (init) => {
        uploadBodies.push(init.body as FormData);
        return okEnvelope({
          image: { url: "https://cdn.example.com/uploaded.png", publicId: "p/1" },
        });
      },
    });

    renderWithProviders(<ManagerProductForm />, { user: manager });

    await screen.findByLabelText("Upload product image");
    const file = new File(["png-bytes"], "tomatoes.png", { type: "image/png" });
    await user.upload(screen.getByLabelText("Upload product image"), file);

    await waitFor(() => {
      expect(screen.getByLabelText(/Primary image URL/)).toHaveValue(
        "https://cdn.example.com/uploaded.png",
      );
    });
    expect(toast.success).toHaveBeenCalledWith("Image uploaded.");
    expect(uploadBodies).toHaveLength(1);
    expect(uploadBodies[0]?.get("folder")).toBe("products");
    expect(fetchMock.mock.calls.some(([url]) => url === "/api/uploads/image")).toBe(true);
  });

  it("shows a warning when image upload is not configured", async () => {
    const user = userEvent.setup();
    defaultHandler({
      onUpload: () =>
        errorEnvelope(503, "UPLOAD_NOT_CONFIGURED", "Cloudinary credentials are missing."),
    });

    renderWithProviders(<ManagerProductForm />, { user: manager });

    await screen.findByLabelText("Upload product image");
    const file = new File(["png-bytes"], "tomatoes.png", { type: "image/png" });
    await user.upload(screen.getByLabelText("Upload product image"), file);

    expect(
      await screen.findByText(
        "Image uploads aren't configured on this server yet. Paste a photo URL instead.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/Primary image URL/)).toHaveValue("");
    expect(toast.success).not.toHaveBeenCalled();
  });

  it("rejects non-image uploads before calling the API", async () => {
    const user = userEvent.setup({ applyAccept: false });
    const fetchMock = defaultHandler();

    renderWithProviders(<ManagerProductForm />, { user: manager });

    await screen.findByLabelText("Upload product image");
    const file = new File(["notes"], "notes.txt", { type: "text/plain" });
    await user.upload(screen.getByLabelText("Upload product image"), file);

    expect(await screen.findByText("Choose a JPG, PNG or WebP image.")).toBeInTheDocument();
    expect(fetchMock.mock.calls.some(([url]) => url === "/api/uploads/image")).toBe(false);
  });
});

describe("ManagerProductForm edit mode", () => {
  it("shows current stock, preserves extra images, omits unchanged category and sends updates", async () => {
    const user = userEvent.setup();
    nav.pathname = "/manager/products/product-1/edit";
    const product = makeManagerProduct({
      id: "product-1",
      name: "Fresh Tomatoes",
      images: [
        "https://images.example.test/primary.jpg",
        "https://images.example.test/second.jpg",
        "https://images.example.test/third.jpg",
      ],
      category: { id: "cat-inactive", name: "Seasonal", slug: "seasonal" },
      stock: 40,
      discountedPrice: 5200,
      regularPrice: 6000,
    });
    const updateBodies: unknown[] = [];
    defaultHandler({
      productResponse: () => okEnvelope({ product }),
      onUpdate: (body) => {
        updateBodies.push(body);
        return okEnvelope({
          product: { ...product, name: "Ripe Tomatoes", discountedPrice: null },
        });
      },
    });

    renderWithProviders(<ManagerProductForm productId="product-1" />, { user: manager });

    expect(await screen.findByText("Current stock: 40")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Edit product" })).toBeInTheDocument();
    expect(screen.queryByLabelText("Stock quantity")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "My store inventory" })).toHaveAttribute(
      "href",
      "/manager/store",
    );
    expect(
      screen.getByText("2 additional existing images are kept when you save changes."),
    ).toBeInTheDocument();

    const categorySelect = screen.getByLabelText("Category") as HTMLSelectElement;
    expect(categorySelect.value).toBe("cat-inactive");
    expect(within(categorySelect).getByRole("option", { name: "Seasonal (inactive)" })).toBeInTheDocument();

    expect(screen.getByLabelText("Product name")).toHaveValue("Fresh Tomatoes");
    expect(screen.getByLabelText("Unit")).toHaveValue("1 kg");
    expect(screen.getByLabelText("Regular price (BDT)")).toHaveValue("60");
    expect(screen.getByLabelText(/Discounted price/)).toHaveValue("52");
    expect(screen.getByLabelText(/Primary image URL/)).toHaveValue(
      "https://images.example.test/primary.jpg",
    );

    const nameInput = screen.getByLabelText("Product name");
    await user.clear(nameInput);
    await user.type(nameInput, "Ripe Tomatoes");
    await user.clear(screen.getByLabelText(/Discounted price/));
    await user.clear(screen.getByLabelText(/Primary image URL/));
    await user.type(
      screen.getByLabelText(/Primary image URL/),
      "https://images.example.test/second.jpg",
    );

    await user.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => {
      expect(updateBodies).toHaveLength(1);
    });
    expect(updateBodies[0]).toEqual({
      name: "Ripe Tomatoes",
      description: product.description,
      unit: "1 kg",
      regularPrice: 6000,
      discountedPrice: null,
      lowStockThreshold: 10,
      images: [
        "https://images.example.test/second.jpg",
        "https://images.example.test/third.jpg",
      ],
      isActive: true,
    });
    expect(updateBodies[0]).not.toHaveProperty("category");
    expect(updateBodies[0]).not.toHaveProperty("stock");
    expect(toast.success).toHaveBeenCalledWith("Product updated.");
    expect(nav.push).toHaveBeenCalledWith("/manager/store");
  });

  it("sends category when the manager changes it", async () => {
    const user = userEvent.setup();
    const product = makeManagerProduct({
      category: { id: "cat-1", name: "Vegetables", slug: "vegetables" },
    });
    const updateBodies: unknown[] = [];
    defaultHandler({
      productResponse: () => okEnvelope({ product }),
      onUpdate: (body) => {
        updateBodies.push(body);
        return okEnvelope({ product: makeManagerProduct({ category: { id: "cat-2", name: "Fruits", slug: "fruits" } }) });
      },
    });

    renderWithProviders(<ManagerProductForm productId="product-1" />, { user: manager });

    await screen.findByLabelText("Category");
    await user.selectOptions(screen.getByLabelText("Category"), "cat-2");
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => {
      expect(updateBodies).toHaveLength(1);
    });
    expect(updateBodies[0]).toMatchObject({ category: "cat-2" });
  });

  it("redirects expired edit sessions to login preserving the edit path", async () => {
    nav.pathname = "/manager/products/product-1/edit";
    defaultHandler({
      productResponse: () =>
        errorEnvelope(401, "UNAUTHENTICATED", "Authentication required."),
    });

    renderWithProviders(<ManagerProductForm productId="product-1" />, { user: manager });

    expect(
      await screen.findByRole("heading", { name: "Please sign in to edit this product." }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Log in" })).toHaveAttribute(
      "href",
      "/login?next=%2Fmanager%2Fproducts%2Fproduct-1%2Fedit",
    );
  });

  it("explains when the edited product is missing", async () => {
    defaultHandler({
      productResponse: () =>
        errorEnvelope(404, "PRODUCT_NOT_FOUND", "Product not found in your store."),
    });

    renderWithProviders(<ManagerProductForm productId="product-1" />, { user: manager });

    expect(
      await screen.findByRole("heading", { name: "We couldn't find that product." }),
    ).toBeInTheDocument();
    const backLinks = screen.getAllByRole("link", { name: "Back to my store" });
    expect(backLinks.length).toBeGreaterThan(0);
    for (const link of backLinks) {
      expect(link).toHaveAttribute("href", "/manager/store");
    }
  });

  it("shows a retryable product load error", async () => {
    const user = userEvent.setup();
    let calls = 0;
    const product = makeManagerProduct();
    defaultHandler({
      productResponse: () => {
        calls += 1;
        if (calls === 1) {
          return errorEnvelope(500, "INTERNAL_ERROR", "Product database is down.");
        }
        return okEnvelope({ product });
      },
    });

    renderWithProviders(<ManagerProductForm productId="product-1" />, { user: manager });

    expect(
      await screen.findByRole("heading", { name: "We couldn't load this product." }),
    ).toBeInTheDocument();
    expect(screen.getByText("Product database is down.")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByLabelText("Product name")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Edit product" })).toBeInTheDocument();
    expect(calls).toBe(2);
  });
});

describe("ManagerProductForm store and category failures", () => {
  it("redirects expired create sessions to login preserving the new-product path", async () => {
    defaultHandler({
      storeResponse: () => errorEnvelope(401, "UNAUTHENTICATED", "Authentication required."),
    });

    renderWithProviders(<ManagerProductForm />, { user: manager });

    expect(
      await screen.findByRole("heading", { name: "Please sign in to add a product." }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Log in" })).toHaveAttribute(
      "href",
      "/login?next=%2Fmanager%2Fproducts%2Fnew",
    );
  });

  it("explains when no store is assigned", async () => {
    defaultHandler({
      storeResponse: () =>
        errorEnvelope(404, "MANAGER_STORE_NOT_FOUND", "No store assigned."),
    });

    renderWithProviders(<ManagerProductForm />, { user: manager });

    expect(await screen.findByRole("heading", { name: "No store assigned yet" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "View profile" })).toHaveAttribute(
      "href",
      "/manager/profile",
    );
  });

  it("shows a retryable store load error", async () => {
    const user = userEvent.setup();
    let storeCalls = 0;
    defaultHandler({
      storeResponse: () => {
        storeCalls += 1;
        if (storeCalls === 1) {
          return errorEnvelope(500, "INTERNAL_ERROR", "Store database is down.");
        }
        return okEnvelope({ store: makeManagerStore() });
      },
    });

    renderWithProviders(<ManagerProductForm />, { user: manager });

    expect(
      await screen.findByRole("heading", { name: "We couldn't load your store." }),
    ).toBeInTheDocument();
    expect(screen.getByText("Store database is down.")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByLabelText("Product name")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Add product" })).toBeInTheDocument();
    expect(storeCalls).toBe(2);
  });

  it("shows a retryable category load error", async () => {
    const user = userEvent.setup();
    let categoryCalls = 0;
    defaultHandler({
      categoriesResponse: () => {
        categoryCalls += 1;
        if (categoryCalls === 1) {
          return errorEnvelope(500, "INTERNAL_ERROR", "Categories are unavailable.");
        }
        return okEnvelope({ categories });
      },
    });

    renderWithProviders(<ManagerProductForm />, { user: manager });

    expect(
      await screen.findByRole("heading", { name: "We couldn't load product categories." }),
    ).toBeInTheDocument();
    expect(screen.getByText("Categories are unavailable.")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByLabelText("Product name")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Add product" })).toBeInTheDocument();
    expect(categoryCalls).toBe(2);
  });
});
