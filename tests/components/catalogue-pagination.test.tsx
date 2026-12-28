import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { CataloguePagination } from "@/features/catalogue/components/catalogue-pagination";

function shopHref(page: number): string {
  return page <= 1 ? "/shop" : `/shop?page=${page}`;
}

describe("CataloguePagination", () => {
  it("renders nothing when there is only one page", () => {
    const { container } = render(
      <CataloguePagination currentPage={1} totalPages={1} hrefForPage={shopHref} />,
    );
    expect(container).toBeEmptyDOMElement();

    const { container: zero } = render(
      <CataloguePagination currentPage={1} totalPages={0} hrefForPage={shopHref} />,
    );
    expect(zero).toBeEmptyDOMElement();
  });

  it("disables previous on page 1 and links to later pages", () => {
    const hrefForPage = vi.fn(shopHref);
    render(
      <CataloguePagination currentPage={1} totalPages={3} hrefForPage={hrefForPage} />,
    );

    const nav = screen.getByRole("navigation", { name: "Pagination" });
    const previous = within(nav).getByRole("link", { name: "Previous page" });
    expect(previous).toHaveAttribute("aria-disabled", "true");
    expect(previous).not.toHaveAttribute("href");

    const next = within(nav).getByRole("link", { name: "Next page" });
    expect(next).toHaveAttribute("href", "/shop?page=2");
    expect(next).toHaveAttribute("rel", "next");

    const current = within(nav).getByText("Page", { selector: ".sr-only" }).parentElement;
    expect(current).toHaveAttribute("aria-current", "page");
    expect(current).toHaveTextContent("Page 1");

    expect(within(nav).getByRole("link", { name: "Page 2" })).toHaveAttribute(
      "href",
      "/shop?page=2",
    );
    expect(within(nav).getByRole("link", { name: "Page 3" })).toHaveAttribute(
      "href",
      "/shop?page=3",
    );
    expect(within(nav).queryByRole("link", { name: "Page 1" })).not.toBeInTheDocument();
    expect(hrefForPage).not.toHaveBeenCalledWith(1);
  });

  it("links previous and next on middle pages and marks the current page", () => {
    render(<CataloguePagination currentPage={2} totalPages={3} hrefForPage={shopHref} />);

    const nav = screen.getByRole("navigation", { name: "Pagination" });
    expect(within(nav).getByRole("link", { name: "Previous page" })).toHaveAttribute(
      "href",
      "/shop",
    );
    expect(within(nav).getByRole("link", { name: "Previous page" })).toHaveAttribute("rel", "prev");
    expect(within(nav).getByRole("link", { name: "Next page" })).toHaveAttribute(
      "href",
      "/shop?page=3",
    );
    expect(within(nav).getByRole("link", { name: "Page 1" })).toHaveAttribute("href", "/shop");
    expect(
      within(nav).getByText("Page", { selector: ".sr-only" }).parentElement,
    ).toHaveTextContent("Page 2");
    expect(within(nav).getByRole("link", { name: "Page 3" })).toBeInTheDocument();
  });

  it("disables next on the last page", () => {
    render(<CataloguePagination currentPage={3} totalPages={3} hrefForPage={shopHref} />);

    const nav = screen.getByRole("navigation", { name: "Pagination" });
    const next = within(nav).getByRole("link", { name: "Next page" });
    expect(next).toHaveAttribute("aria-disabled", "true");
    expect(next).not.toHaveAttribute("href");
    expect(within(nav).getByRole("link", { name: "Previous page" })).toHaveAttribute(
      "href",
      "/shop?page=2",
    );
  });

  it("collapses long page ranges with accessible ellipses", () => {
    render(<CataloguePagination currentPage={5} totalPages={10} hrefForPage={shopHref} />);

    const nav = screen.getByRole("navigation", { name: "Pagination" });
    expect(within(nav).getAllByText("…")).toHaveLength(2);
    expect(within(nav).getByRole("link", { name: "Page 1" })).toBeInTheDocument();
    expect(within(nav).getByRole("link", { name: "Page 4" })).toBeInTheDocument();
    expect(within(nav).getByRole("link", { name: "Page 6" })).toBeInTheDocument();
    expect(within(nav).getByRole("link", { name: "Page 10" })).toBeInTheDocument();
    expect(within(nav).queryByRole("link", { name: "Page 2" })).not.toBeInTheDocument();
    expect(
      within(nav).getByText("Page", { selector: ".sr-only" }).parentElement,
    ).toHaveTextContent("Page 5");
    expect(
      within(nav).getByText("Page", { selector: ".sr-only" }).parentElement,
    ).toHaveAttribute("aria-current", "page");
  });

  it("clamps out-of-range current pages before rendering controls", () => {
    render(<CataloguePagination currentPage={99} totalPages={3} hrefForPage={shopHref} />);

    const nav = screen.getByRole("navigation", { name: "Pagination" });
    expect(
      within(nav).getByText("Page", { selector: ".sr-only" }).parentElement,
    ).toHaveTextContent("Page 3");
    expect(within(nav).getByRole("link", { name: "Next page" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    expect(within(nav).getByRole("link", { name: "Previous page" })).toHaveAttribute(
      "href",
      "/shop?page=2",
    );
  });
});
