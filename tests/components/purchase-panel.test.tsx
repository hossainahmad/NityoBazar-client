import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { PurchasePanel } from "@/features/catalogue/components/purchase-panel";

describe("PurchasePanel", () => {
  it("lets the shopper choose a quantity within available stock and keeps cart disabled", async () => {
    const user = userEvent.setup();
    render(<PurchasePanel name="Fresh Tomatoes" unit="1 kg" stock={5} inStock />);

    const quantity = screen.getByLabelText("Quantity");
    expect(quantity).toHaveValue(1);
    expect(quantity).toHaveAttribute("readonly");

    const decrease = screen.getByRole("button", { name: "Decrease quantity" });
    const increase = screen.getByRole("button", { name: "Increase quantity" });

    expect(decrease).toBeDisabled();
    expect(increase).toBeEnabled();

    await user.click(increase);
    await user.click(increase);
    expect(quantity).toHaveValue(3);
    expect(decrease).toBeEnabled();

    await user.click(decrease);
    expect(quantity).toHaveValue(2);

    await user.click(increase);
    await user.click(increase);
    await user.click(increase);
    expect(quantity).toHaveValue(5);
    expect(increase).toBeDisabled();

    const addToCart = screen.getByRole("button", { name: "Add to cart" });
    expect(addToCart).toBeDisabled();
    const note = "Cart and checkout aren't live yet — ordering opens in the next release.";
    expect(screen.getByText(note)).toBeInTheDocument();
    expect(addToCart).toHaveAttribute("aria-describedby", "purchase-note");
    expect(quantity).toHaveAttribute("aria-describedby", "purchase-note");
    expect(document.getElementById("purchase-note")).toHaveTextContent(note);
    expect(screen.getByText(/Sold as:/).closest("p")).toHaveTextContent(
      "Sold as: 1 kg · Fresh Tomatoes",
    );
  });

  it("cannot increase beyond a single available unit", () => {
    render(<PurchasePanel name="Himsagar Mangoes" unit="1 kg" stock={1} inStock />);

    expect(screen.getByRole("button", { name: "Increase quantity" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Decrease quantity" })).toBeDisabled();
    expect(screen.getByLabelText("Quantity")).toHaveValue(1);
  });

  it("disables all controls and explains the outage for out-of-stock products", () => {
    render(<PurchasePanel name="Deshi Eggs" unit="1 dozen" stock={0} inStock={false} />);

    expect(screen.getByLabelText("Quantity")).toHaveValue(1);
    expect(screen.getByRole("button", { name: "Decrease quantity" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Increase quantity" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Add to cart" })).toBeDisabled();

    const note =
      "This item is out of stock. Cart and checkout will open in an upcoming release.";
    expect(document.getElementById("purchase-note")).toHaveTextContent(note);
    expect(screen.getByText(/Sold as:/).closest("p")).toHaveTextContent("Sold as: 1 dozen");
    expect(screen.queryByText("Deshi Eggs", { selector: "span" })).not.toBeInTheDocument();
  });
});
