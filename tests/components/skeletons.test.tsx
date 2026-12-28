import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  CategoryGridSkeleton,
  ProductCardSkeleton,
  ProductDetailSkeleton,
  ProductGridSkeleton,
  ShopSkeleton,
  StoreDetailSkeleton,
  StoreGridSkeleton,
} from "@/features/catalogue/components/skeletons";

describe("catalogue skeletons", () => {
  it("announces the default product grid loading state", () => {
    render(<ProductGridSkeleton />);

    const status = screen.getByRole("status");
    expect(status).toHaveAttribute("aria-live", "polite");
    expect(screen.getByText("Loading products")).toHaveClass("sr-only");

    const visual = status.querySelector('[aria-hidden="true"]');
    expect(visual).not.toBeNull();
    expect(visual!.children).toHaveLength(8);
  });

  it("supports custom labels, counts and dark surfaces for featured sections", () => {
    const { container } = render(
      <ProductGridSkeleton count={4} label="Loading special offers" tone="dark" />,
    );

    expect(screen.getByText("Loading special offers")).toHaveClass("sr-only");
    const visual = container.querySelector('[aria-hidden="true"]')!;
    expect(visual.children).toHaveLength(4);
    expect(visual.firstElementChild).toHaveClass("border-cream/10");
  });

  it("renders a single product card skeleton", () => {
    const { container } = render(<ProductCardSkeleton />);
    expect(container.querySelector('[data-slot="skeleton"]')).not.toBeNull();
  });

  it.each([
    ["Loading categories", <CategoryGridSkeleton key="categories" />],
    ["Loading stores", <StoreGridSkeleton key="stores" />],
    ["Loading shop", <ShopSkeleton key="shop" />],
    ["Loading product", <ProductDetailSkeleton key="product" />],
    ["Loading store", <StoreDetailSkeleton key="store" />],
  ] as const)("announces %s to assistive technology", (label, ui) => {
    render(ui);

    const status = screen.getByRole("status");
    expect(status).toHaveAttribute("aria-live", "polite");
    expect(screen.getByText(label)).toHaveClass("sr-only");
    expect(status.querySelector('[aria-hidden="true"]')).not.toBeNull();
  });
});
