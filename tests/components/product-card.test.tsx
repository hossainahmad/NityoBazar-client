import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ProductGrid } from "@/features/catalogue/components/product-grid";
import { ProductCard } from "@/features/catalogue/components/product-card";
import { makeProduct } from "../fixtures/catalogue";

function decodedSrc(element: Element | null): string {
  return decodeURIComponent(element?.getAttribute("src") ?? "");
}

describe("ProductCard", () => {
  it("renders a discounted, in-stock product with honest pricing and links", () => {
    const { container } = render(<ProductCard product={makeProduct()} />);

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
    expect(cartLink).toHaveAttribute("href", "/products/fresh-tomatoes");
    expect(cartLink).toHaveTextContent("Add to cart");

    const image = container.querySelector("img");
    expect(image).toHaveAttribute("alt", "");
    expect(decodedSrc(image)).toContain("tomatoes-1.jpg");
  });

  it("shows no discount badge or strikethrough price without an active discount", () => {
    const { container } = render(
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
    expect(screen.queryByText(/-\\d+%/)).not.toBeInTheDocument();
    expect(screen.queryByText("Regular price")).not.toBeInTheDocument();
    expect(container.querySelector("del")).toBeNull();
  });

  it("warns when stock is running low", () => {
    render(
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
    const { container } = render(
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
    const { container } = render(
      <ProductCard product={makeProduct({ images: [] })} />,
    );

    expect(container.querySelector("img")).toBeNull();
  });
});

describe("ProductGrid", () => {
  it("renders a list with one card per product", () => {
    const products = [
      makeProduct(),
      makeProduct({ id: "p2", slug: "red-potatoes", name: "Red Potatoes" }),
      makeProduct({ id: "p3", slug: "himsagar-mangoes", name: "Himsagar Mangoes" }),
    ];

    render(<ProductGrid products={products} />);

    const list = screen.getByRole("list");
    expect(within(list).getAllByRole("listitem")).toHaveLength(3);
    expect(within(list).getAllByRole("article")).toHaveLength(3);
  });
});
