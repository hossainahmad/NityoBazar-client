import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { Button } from "@/components/ui/button";

describe("Button", () => {
  it("renders an accessible button with default primary styling", () => {
    render(<Button>Add to basket</Button>);
    const button = screen.getByRole("button", { name: "Add to basket" });

    expect(button).toHaveAttribute("type", "button");
    expect(button).not.toBeDisabled();
    expect(button).toHaveClass("bg-forest", "text-cream", "h-11", "rounded-full");
  });

  it("applies variant and size classes", () => {
    render(
      <>
        <Button variant="accent" size="lg">
          Accent
        </Button>
        <Button variant="secondary" size="sm">
          Secondary
        </Button>
        <Button variant="destructive">Delete</Button>
      </>,
    );

    expect(screen.getByRole("button", { name: "Accent" })).toHaveClass("bg-gold", "h-12");
    expect(screen.getByRole("button", { name: "Secondary" })).toHaveClass("bg-paper", "h-9");
    expect(screen.getByRole("button", { name: "Delete" })).toHaveClass("bg-danger");
  });

  it("calls onClick for pointer and keyboard activation", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Place order</Button>);

    await user.click(screen.getByRole("button", { name: "Place order" }));
    expect(onClick).toHaveBeenCalledTimes(1);

    screen.getByRole("button", { name: "Place order" }).focus();
    await user.keyboard("{Enter}");
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it("shows a spinner, disables itself and marks aria-busy while loading", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    const { container } = render(
      <Button loading onClick={onClick}>
        Saving changes
      </Button>,
    );

    const button = screen.getByRole("button", { name: "Saving changes" });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("aria-busy", "true");
    expect(container.querySelector("svg.animate-spin")).toBeInTheDocument();

    await user.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("does not fire onClick when disabled", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <Button disabled onClick={onClick}>
        Unavailable
      </Button>,
    );

    const button = screen.getByRole("button", { name: "Unavailable" });
    expect(button).toBeDisabled();
    await user.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("forwards the submit type and extra attributes", () => {
    render(
      <Button type="submit" name="checkout" value="cod" aria-describedby="hint">
        Checkout
      </Button>,
    );

    const button = screen.getByRole("button", { name: "Checkout" });
    expect(button).toHaveAttribute("type", "submit");
    expect(button).toHaveAttribute("name", "checkout");
    expect(button).toHaveAttribute("value", "cod");
    expect(button).toHaveAttribute("aria-describedby", "hint");
  });

  it("renders its child element when asChild is set", () => {
    render(
      <Button asChild size="lg" variant="secondary">
        <a href="/shop">Visit the shop</a>
      </Button>,
    );

    const link = screen.getByRole("link", { name: "Visit the shop" });
    expect(link).toHaveAttribute("href", "/shop");
    expect(link).toHaveClass("bg-paper", "h-12");
    expect(screen.queryByRole("button", { name: "Visit the shop" })).not.toBeInTheDocument();
  });
});
