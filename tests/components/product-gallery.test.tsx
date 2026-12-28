import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { ProductGallery } from "@/features/catalogue/components/product-gallery";

function decodedSrc(element: Element | null): string {
  return decodeURIComponent(element?.getAttribute("src") ?? "");
}

const images = [
  "https://images.example.test/tomatoes-1.jpg",
  "https://images.example.test/tomatoes-2.jpg",
];

describe("ProductGallery", () => {
  it("shows a labelled main image with selectable thumbnails", async () => {
    const user = userEvent.setup();
    const { container } = render(<ProductGallery images={images} name="Fresh Tomatoes" />);

    const main = () => container.querySelector('img[alt="Fresh Tomatoes"]');
    expect(decodedSrc(main())).toContain("tomatoes-1.jpg");

    const list = screen.getByRole("list", { name: "Product images" });
    expect(list).toHaveAttribute("role", "list");
    const first = screen.getByRole("button", { name: "Show image 1 of 2" });
    const second = screen.getByRole("button", { name: "Show image 2 of 2" });
    expect(first).toHaveAttribute("aria-pressed", "true");
    expect(second).toHaveAttribute("aria-pressed", "false");

    await user.click(second);

    expect(first).toHaveAttribute("aria-pressed", "false");
    expect(second).toHaveAttribute("aria-pressed", "true");
    expect(decodedSrc(main())).toContain("tomatoes-2.jpg");
  });

  it("hides thumbnails when only one image is available", () => {
    render(<ProductGallery images={[images[0]]} name="Fresh Tomatoes" />);

    expect(screen.queryByRole("list", { name: "Product images" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Show image/ })).not.toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Fresh Tomatoes" })).toBeInTheDocument();
  });

  it("ignores empty image entries", () => {
    render(<ProductGallery images={["", images[0], ""]} name="Fresh Tomatoes" />);

    expect(screen.queryByRole("button", { name: /Show image/ })).not.toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Fresh Tomatoes" })).toBeInTheDocument();
  });

  it("renders an honest no-photo placeholder when there are no images", () => {
    const { container } = render(<ProductGallery images={[]} name="Fresh Tomatoes" />);

    expect(container.querySelector("img")).toBeNull();
    expect(
      screen.getByRole("img", { name: "Fresh Tomatoes — no photo available" }),
    ).toBeInTheDocument();
    expect(screen.getByText("No photo available")).toBeInTheDocument();
  });
});
