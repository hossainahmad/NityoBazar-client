import { render, screen } from "@testing-library/react";
import { Package, ShoppingBasket, Store } from "lucide-react";
import Link from "next/link";
import { describe, expect, it } from "vitest";

import { ComingSoon } from "@/components/shared/coming-soon";
import { EmptyState } from "@/components/shared/empty-state";

describe("EmptyState", () => {
  it("renders a level-2 heading by default with supporting copy", () => {
    render(
      <EmptyState
        icon={Package}
        title="No orders yet"
        description="Your first order will appear here."
      />,
    );

    const heading = screen.getByRole("heading", { level: 2, name: "No orders yet" });
    expect(heading).toHaveClass("text-forest");
    expect(screen.getByText("Your first order will appear here.")).toBeInTheDocument();
    expect(screen.queryByText(/example/i)).not.toBeInTheDocument();
  });

  it("supports a page-level heading, eyebrow and actions", () => {
    render(
      <EmptyState
        icon={Store}
        eyebrow="Opening soon"
        title="The shelves are being stocked."
        description="Come back soon."
        titleAs="h1"
        actions={<Link href="/">Back to home</Link>}
      />,
    );

    expect(
      screen.getByRole("heading", { level: 1, name: "The shelves are being stocked." }),
    ).toBeInTheDocument();
    expect(screen.getByText("Opening soon")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to home" })).toHaveAttribute("href", "/");
  });

  it("inverts colours for dark surfaces", () => {
    render(
      <EmptyState
        icon={Package}
        tone="dark"
        title="Nothing to approve"
        description="New manager applications appear here."
      />,
    );

    expect(screen.getByRole("heading", { name: "Nothing to approve" })).toHaveClass("text-cream");
    expect(screen.getByText("New manager applications appear here.")).toHaveClass("text-cream/80");
  });

  it("marks the icon as decorative", () => {
    const { container } = render(
      <EmptyState icon={ShoppingBasket} title="Empty" description="Nothing here." />,
    );

    const svg = container.querySelector("svg");
    expect(svg).toHaveAttribute("aria-hidden", "true");
  });
});

describe("ComingSoon", () => {
  it("renders an honest placeholder with a default working home link", () => {
    render(
      <ComingSoon
        icon={Store}
        eyebrow="Opening soon"
        title="The shelves are being stocked."
        description="Our marketplace opens shortly."
      />,
    );

    expect(
      screen.getByRole("heading", { level: 1, name: "The shelves are being stocked." }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to home" })).toHaveAttribute("href", "/");
  });

  it("renders custom primary and secondary actions", () => {
    render(
      <ComingSoon
        icon={Store}
        eyebrow="Accounts opening soon"
        title="Welcome back is almost ready."
        description="Sign in soon."
        primaryAction={{ label: "Create an account", href: "/register" }}
        secondaryAction={{ label: "Back to home", href: "/" }}
      />,
    );

    expect(screen.getByRole("link", { name: "Create an account" })).toHaveAttribute(
      "href",
      "/register",
    );
    expect(screen.getByRole("link", { name: "Back to home" })).toHaveAttribute("href", "/");
  });
});
