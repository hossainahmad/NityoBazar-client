import { fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";
import { afterEach, describe, expect, it, vi } from "vitest";

import { PurchasePanel } from "@/features/catalogue/components/purchase-panel";
import { makeCart, makeUser } from "../fixtures/phase5";
import { errorEnvelope, okEnvelope, requestBody, stubFetch } from "../helpers/fetch";
import { renderWithProviders } from "../helpers/render";

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

const baseProps = {
  productId: "product-1",
  name: "Fresh Tomatoes",
  unit: "1 kg",
  stock: 5,
  inStock: true,
  returnTo: "/products/fresh-tomatoes",
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("PurchasePanel", () => {
  it("lets a guest choose a quantity within available stock and links to login", async () => {
    const user = userEvent.setup();
    renderWithProviders(<PurchasePanel {...baseProps} />);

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

    const addToCart = screen.getByRole("link", { name: "Add to cart" });
    expect(addToCart).toHaveAttribute("href", "/login?next=%2Fproducts%2Ffresh-tomatoes");
    expect(addToCart).toHaveAttribute("aria-describedby", "purchase-note");

    const note = "Sign in with a customer account to add this item to your cart.";
    expect(screen.getByText(note)).toBeInTheDocument();
    expect(quantity).toHaveAttribute("aria-describedby", "purchase-note");
    expect(document.getElementById("purchase-note")).toHaveTextContent(note);
    expect(screen.getByText(/Sold as:/).closest("p")).toHaveTextContent(
      "Sold as: 1 kg · Fresh Tomatoes",
    );
  });

  it("cannot increase beyond a single available unit", () => {
    renderWithProviders(<PurchasePanel {...baseProps} stock={1} />);

    expect(screen.getByRole("button", { name: "Increase quantity" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Decrease quantity" })).toBeDisabled();
    expect(screen.getByLabelText("Quantity")).toHaveValue(1);
  });

  it("caps quantity at the server cart limit of 99 units", async () => {
    renderWithProviders(<PurchasePanel {...baseProps} stock={250} />);

    const increase = screen.getByRole("button", { name: "Increase quantity" });
    for (let i = 0; i < 120; i += 1) {
      fireEvent.click(increase);
    }

    await waitFor(() => {
      expect(screen.getByLabelText("Quantity")).toHaveValue(99);
    });
    expect(increase).toBeDisabled();
  });

  it("disables all controls and explains the outage for out-of-stock products", () => {
    renderWithProviders(
      <PurchasePanel {...baseProps} name="Deshi Eggs" unit="1 dozen" stock={0} inStock={false} />,
    );

    expect(screen.getByLabelText("Quantity")).toHaveValue(1);
    expect(screen.getByRole("button", { name: "Decrease quantity" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Increase quantity" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Out of stock" })).toBeDisabled();

    const note = "This item is out of stock right now. Check back soon.";
    expect(document.getElementById("purchase-note")).toHaveTextContent(note);
    expect(screen.getByText(/Sold as:/).closest("p")).toHaveTextContent("Sold as: 1 dozen");
    expect(screen.queryByText("Deshi Eggs", { selector: "span" })).not.toBeInTheDocument();
  });

  it("adds the selected quantity to the server cart for customers", async () => {
    const user = userEvent.setup();
    const fetchMock = stubFetch((url, init) => {
      if (url === "/api/cart/items" && init.method === "POST") {
        return okEnvelope({ cart: makeCart() });
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    renderWithProviders(<PurchasePanel {...baseProps} />, { user: makeUser() });

    const increase = screen.getByRole("button", { name: "Increase quantity" });
    await user.click(increase);
    await user.click(increase);
    expect(screen.getByLabelText("Quantity")).toHaveValue(3);

    await user.click(screen.getByRole("button", { name: "Add to cart" }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/cart/items",
        expect.objectContaining({ method: "POST", credentials: "include" }),
      );
    });
    const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(requestBody(init)).toEqual({ productId: "product-1", quantity: 3 });
    expect(toast.success).toHaveBeenCalledWith(
      "Added 3 × Fresh Tomatoes to your cart",
      expect.objectContaining({ description: expect.any(String) }),
    );
  });

  it("shows an inline error when the cart API rejects the add", async () => {
    const user = userEvent.setup();
    stubFetch(() =>
      errorEnvelope(409, "INSUFFICIENT_STOCK", "Only 5 left in stock."),
    );

    renderWithProviders(<PurchasePanel {...baseProps} />, { user: makeUser() });
    await user.click(screen.getByRole("button", { name: "Add to cart" }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        "The requested quantity is more than the available stock.",
      );
    });
    expect(toast.error).toHaveBeenCalledWith(
      "The requested quantity is more than the available stock.",
    );
  });

  it("blocks non-customer accounts with an explicit message", async () => {
    const user = userEvent.setup();
    const fetchMock = stubFetch(() => errorEnvelope(500, "UNEXPECTED", "Should not be called"));

    renderWithProviders(<PurchasePanel {...baseProps} />, {
      user: makeUser({ role: "manager" }),
    });

    expect(
      screen.getByText("Only customer accounts can add items to a cart."),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Add to cart" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Only customer accounts can add items to a cart.",
    );
    expect(toast.error).toHaveBeenCalledWith("Only customer accounts can add items to a cart.");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
