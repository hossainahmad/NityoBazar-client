import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ProductCard } from "@/features/catalogue/components/product-card";
import { ProductGrid } from "@/features/catalogue/components/product-grid";
import { makeCart, makeUser } from "../fixtures/phase5";
import { makeProduct } from "../fixtures/catalogue";
import { errorEnvelope, okEnvelope, requestBody, stubFetch } from "../helpers/fetch";
import { renderWithProviders } from "../helpers/render";

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

function decodedSrc(element: Element | null): string {
  return decodeURIComponent(element?.getAttribute("src") ?? "");
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("ProductCard", () => {
  it("renders a discounted, in-stock product with honest pricing and a guest login CTA", () => {
    const { container, queryClient } = renderWithProviders(
      <ProductCard product={makeProduct()} />,
    );

    const card = container.querySelector('[data-product-card="fresh-tomatoes"]');
    expect(card).not.toBeNull();

    expect(screen.getByText("Fresh Vegetables")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Fresh Tomatoes" })).toHaveAttribute(
      "href",
      "/products/fresh-tomatoes",
    );
    expect(screen.getByText("Shonali Bazar")).toBeInTheDocument();
    expect(screen.getByText("৳52")).toBeInTheDocument();

    const regular = screen.getByText("৳60").closest("del");
    expect(regular).not.toBeNull();
    expect(within(regular!).getByText("Regular price")).toHaveClass("sr-only");

    expect(screen.getByText("-13%")).toBeInTheDocument();
    expect(screen.getByText("1 kg")).toBeInTheDocument();
    expect(screen.getByText("In stock")).toBeInTheDocument();

    const cartLink = screen.getByRole("link", { name: "Add to cart: Fresh Tomatoes" });
    expect(cartLink).toHaveAttribute("href", "/login?next=%2Fproducts%2Ffresh-tomatoes");
    expect(cartLink).toHaveTextContent("Add to cart");

    const image = container.querySelector("img");
    expect(image).toHaveAttribute("alt", "");
    expect(decodedSrc(image)).toContain("tomatoes-1.jpg");
    expect(queryClient).toBeDefined();
  });

  it("shows no discount badge or strikethrough price without an active discount", () => {
    const { container } = renderWithProviders(
      <ProductCard
        product={makeProduct({
          slug: "red-potatoes",
          name: "Red Potatoes",
          discountedPrice: null,
          effectivePrice: 4200,
          regularPrice: 4200,
          discountPercent: 0,
        })}
      />,
    );

    expect(screen.getByText("৳42")).toBeInTheDocument();
    expect(screen.queryByText(/-\d+%/)).not.toBeInTheDocument();
    expect(screen.queryByText("Regular price")).not.toBeInTheDocument();
    expect(container.querySelector("del")).toBeNull();
  });

  it("warns when stock is running low", () => {
    renderWithProviders(
      <ProductCard
        product={makeProduct({
          stock: 3,
          lowStock: true,
          discountedPrice: null,
          effectivePrice: 6000,
          regularPrice: 6000,
          discountPercent: 0,
        })}
      />,
    );

    expect(screen.getByText("Only 3 left")).toBeInTheDocument();
    expect(screen.queryByText("In stock")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Add to cart: Fresh Tomatoes" })).toBeInTheDocument();
  });

  it("disables purchasing for out-of-stock products", () => {
    const { container } = renderWithProviders(
      <ProductCard
        product={makeProduct({
          slug: "deshi-eggs",
          name: "Deshi Eggs",
          inStock: false,
          stock: 0,
          lowStock: false,
          discountedPrice: null,
          effectivePrice: 1200,
          regularPrice: 1200,
          discountPercent: 0,
        })}
      />,
    );

    expect(screen.getByText("Deshi Eggs", { selector: "a" })).toHaveAttribute(
      "href",
      "/products/deshi-eggs",
    );
    const disabled = screen.getByRole("button", { name: "Out of stock" });
    expect(disabled).toBeDisabled();
    expect(screen.queryByRole("link", { name: /Add to cart/ })).not.toBeInTheDocument();
    // Out-of-stock badge plus the stock status line.
    expect(screen.getAllByText("Out of stock").length).toBeGreaterThanOrEqual(2);
    expect(container.querySelector("img")).not.toBeNull();
  });

  it("renders a placeholder when a product has no image", () => {
    const { container } = renderWithProviders(
      <ProductCard product={makeProduct({ images: [] })} />,
    );

    expect(container.querySelector("img")).toBeNull();
  });

  it("adds the product to the server cart for signed-in customers", async () => {
    const user = userEvent.setup();
    const fetchMock = stubFetch((url, init) => {
      if (url === "/api/cart/items" && init.method === "POST") {
        return okEnvelope({ cart: makeCart() });
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    renderWithProviders(<ProductCard product={makeProduct()} />, { user: makeUser() });

    await user.click(screen.getByRole("button", { name: "Add to cart: Fresh Tomatoes" }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/cart/items",
        expect.objectContaining({ method: "POST", credentials: "include" }),
      );
    });
    const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(requestBody(init)).toEqual({ productId: "product-1", quantity: 1 });
    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith(
        "Fresh Tomatoes added to cart",
        expect.objectContaining({ description: expect.any(String) }),
      );
    });
  });

  it("shows the server error message when adding to the cart fails", async () => {
    const user = userEvent.setup();
    stubFetch(() =>
      errorEnvelope(409, "INSUFFICIENT_STOCK", "Only 1 left in stock."),
    );

    renderWithProviders(<ProductCard product={makeProduct()} />, { user: makeUser() });
    await user.click(screen.getByRole("button", { name: "Add to cart: Fresh Tomatoes" }));

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith(
        "The requested quantity is more than the available stock.",
      );
    });
  });

  it("explains that only customer accounts can add to a cart", async () => {
    const user = userEvent.setup();
    const fetchMock = stubFetch(() => errorEnvelope(500, "UNEXPECTED", "Should not be called"));

    renderWithProviders(<ProductCard product={makeProduct()} />, {
      user: makeUser({ role: "manager" }),
    });
    await user.click(screen.getByRole("button", { name: "Add to cart: Fresh Tomatoes" }));

    expect(toast.error).toHaveBeenCalledWith("Only customer accounts can add items to a cart.");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("ProductGrid", () => {
  it("renders a list with one card per product", () => {
    const products = [
      makeProduct(),
      makeProduct({ id: "p2", slug: "red-potatoes", name: "Red Potatoes" }),
      makeProduct({ id: "p3", slug: "himsagar-mangoes", name: "Himsagar Mangoes" }),
    ];

    renderWithProviders(<ProductGrid products={products} />);

    const list = screen.getByRole("list");
    expect(within(list).getAllByRole("listitem")).toHaveLength(3);
    expect(within(list).getAllByRole("article")).toHaveLength(3);
  });
});
