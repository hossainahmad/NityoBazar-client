import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CartView } from "@/features/cart/components/cart-view";
import type { ResolvedCart, ResolvedCartItem } from "@/types/cart";
import {
  makeCart,
  makeCartGroup,
  makeCartItem,
  makeCartProduct,
  makeEmptyCart,
  makeGroupSummary,
  makeUser,
} from "../../fixtures/phase5";
import { errorEnvelope, okEnvelope, requestBody, stubFetch } from "../../helpers/fetch";
import { renderWithProviders } from "../../helpers/render";

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

const customer = makeUser();

function cartWithQuantity(quantity: number): ResolvedCart {
  const product = makeCartProduct();
  const item = makeCartItem({
    product,
    quantity,
    lineSubtotal: product.regularPrice * quantity,
    lineDiscount: (product.regularPrice - product.effectivePrice) * quantity,
    lineTotal: product.effectivePrice * quantity,
  });
  const summary = makeGroupSummary({
    itemCount: quantity,
    subtotal: product.regularPrice * quantity,
    discountTotal: (product.regularPrice - product.effectivePrice) * quantity,
    deliveryCharge: 6000,
    total: product.effectivePrice * quantity + 6000,
  });
  return {
    items: [item],
    groups: [makeCartGroup({ items: [item], summary })],
    summary: {
      itemCount: quantity,
      subtotal: summary.subtotal,
      discountTotal: summary.discountTotal,
      deliveryCharge: 6000,
      total: summary.total,
      unavailableCount: 0,
      deliveryFee: 6000,
      freeDeliveryThreshold: 150000,
    },
  };
}

function cartWithUnavailableItem(): ResolvedCart {
  const product = makeCartProduct({
    id: "product-2",
    name: "Deshi Eggs",
    slug: "deshi-eggs",
    stock: 2,
    unit: "1 dozen",
  });
  const unavailable = makeCartItem({
    productId: "product-2",
    product,
    quantity: 5,
    available: false,
    reason: "Only 2 left in stock.",
    lineSubtotal: 0,
    lineDiscount: 0,
    lineTotal: 0,
  });
  const available = makeCartItem();
  const items = [available, unavailable];
  const summary = makeGroupSummary();
  return {
    items,
    groups: [makeCartGroup({ items, summary })],
    summary: {
      itemCount: 7,
      subtotal: 12000,
      discountTotal: 1600,
      deliveryCharge: 6000,
      total: 16400,
      unavailableCount: 1,
      deliveryFee: 6000,
      freeDeliveryThreshold: 150000,
    },
  };
}

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("CartView", () => {
  it("shows a loading placeholder while the cart request is in flight", () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise(() => {})),
    );

    renderWithProviders(<CartView />, { user: customer });

    expect(document.querySelector('[aria-label="Loading your cart"]')).not.toBeNull();
  });

  it("renders grouped store items, server pricing, discount and delivery progress", async () => {
    const fetchMock = stubFetch(() => okEnvelope({ cart: makeCart() }));
    renderWithProviders(<CartView />, { user: customer });

    const storeSection = await screen.findByRole("region", {
      name: "Cart items from Shonali Bazar",
    });
    const store = within(storeSection);

    expect(store.getByRole("link", { name: "Shonali Bazar" })).toHaveAttribute(
      "href",
      "/stores/shonali-bazar",
    );
    expect(store.getByText("2 available")).toBeInTheDocument();
    expect(store.getByRole("link", { name: "Fresh Tomatoes" })).toHaveAttribute(
      "href",
      "/products/fresh-tomatoes",
    );
    expect(store.getByText("1 kg")).toBeInTheDocument();
    expect(store.getByText("৳52")).toBeInTheDocument();
    expect(store.getByText("Regular price", { selector: ".sr-only" })).toBeInTheDocument();
    expect(store.getByLabelText("Quantity of Fresh Tomatoes")).toHaveTextContent("2");
    expect(store.getByText("-৳16")).toBeInTheDocument();
    expect(store.getByText("Items subtotal").nextElementSibling).toHaveTextContent("৳120");
    expect(store.getByText("Delivery").nextElementSibling).toHaveTextContent("৳60");
    expect(store.getByText("Store total").nextElementSibling).toHaveTextContent("৳164");
    expect(storeSection.textContent?.replace(/\s+/g, " ")).toContain(
      "Add ৳1,380 more from Shonali Bazar for free delivery.",
    );
    expect(
      store.getByRole("progressbar", {
        name: "Progress toward free delivery from Shonali Bazar",
      }),
    ).toHaveAttribute("aria-valuenow", "8");

    const summary = within(screen.getByRole("complementary", { name: "Order summary" }));
    expect(summary.getByText("Items").nextElementSibling).toHaveTextContent("2");
    expect(summary.getByText("Subtotal").nextElementSibling).toHaveTextContent("৳120");
    expect(summary.getByText("Discounts").nextElementSibling).toHaveTextContent("-৳16");
    expect(summary.getByText("Total").nextElementSibling).toHaveTextContent("৳164");
    expect(summary.getByRole("link", { name: "Proceed to checkout" })).toHaveAttribute(
      "href",
      "/checkout",
    );

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/cart",
      expect.objectContaining({ method: "GET", credentials: "include" }),
    );
  });

  it("shows the free-delivery applied label and free delivery line when the threshold is met", async () => {
    const subtotal = 150000;
    const item = makeCartItem({
      product: makeCartProduct({
        regularPrice: 150000,
        discountedPrice: null,
        effectivePrice: 150000,
        discountPercent: 0,
      }),
      quantity: 1,
      lineSubtotal: subtotal,
      lineDiscount: 0,
      lineTotal: subtotal,
    });
    const summary = makeGroupSummary({
      itemCount: 1,
      subtotal,
      discountTotal: 0,
      deliveryCharge: 0,
      total: subtotal,
      freeDeliveryApplied: true,
    });
    const cart: ResolvedCart = {
      items: [item],
      groups: [makeCartGroup({ items: [item], summary })],
      summary: {
        itemCount: 1,
        subtotal,
        discountTotal: 0,
        deliveryCharge: 0,
        total: subtotal,
        unavailableCount: 0,
        deliveryFee: 6000,
        freeDeliveryThreshold: 150000,
      },
    };
    stubFetch(() => okEnvelope({ cart }));
    renderWithProviders(<CartView />, { user: customer });

    const storeSection = await screen.findByRole("region", {
      name: "Cart items from Shonali Bazar",
    });
    const store = within(storeSection);
    expect(store.getByText("Free delivery applied for Shonali Bazar.")).toBeInTheDocument();
    expect(store.getByText("Delivery").nextElementSibling).toHaveTextContent("Free");
    expect(store.queryByRole("progressbar")).not.toBeInTheDocument();
    const aside = within(screen.getByRole("complementary", { name: "Order summary" }));
    expect(aside.getByText("Delivery").nextElementSibling).toHaveTextContent("Free");
    expect(aside.queryByText("Discounts")).not.toBeInTheDocument();
  });

  it("increments quantity through PATCH and updates totals from the response", async () => {
    const user = userEvent.setup();
    const fetchMock = stubFetch((url, init) => {
      if (url === "/api/cart" && init.method === "GET") return okEnvelope({ cart: makeCart() });
      if (url === "/api/cart/items/product-1" && init.method === "PATCH") {
        return okEnvelope({ cart: cartWithQuantity(3) });
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });
    renderWithProviders(<CartView />, { user: customer });

    const increase = await screen.findByRole("button", {
      name: "Increase quantity of Fresh Tomatoes",
    });
    expect(screen.getByRole("button", { name: "Decrease quantity of Fresh Tomatoes" })).toBeEnabled();

    await user.click(increase);

    await waitFor(() => {
      expect(screen.getByLabelText("Quantity of Fresh Tomatoes")).toHaveTextContent("3");
    });
    const patchCall = fetchMock.mock.calls.find(
      ([url, init]) => url === "/api/cart/items/product-1" && init?.method === "PATCH",
    );
    expect(patchCall).toBeDefined();
    expect(requestBody(patchCall![1] as RequestInit)).toEqual({ quantity: 3 });
    expect(screen.getAllByText("-৳24")).toHaveLength(2);
    expect(
      screen.getByRole("complementary", { name: "Order summary" }).textContent,
    ).toContain("৳216");
  });

  it("disables decrease at quantity 1", async () => {
    stubFetch(() => okEnvelope({ cart: cartWithQuantity(1) }));
    renderWithProviders(<CartView />, { user: customer });

    const decrease = await screen.findByRole("button", {
      name: "Decrease quantity of Fresh Tomatoes",
    });
    expect(decrease).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Increase quantity of Fresh Tomatoes" }),
    ).toBeEnabled();
  });

  it("disables increase at the available stock ceiling", async () => {
    const lowStock = cartWithQuantity(2);
    const lowStockProduct = makeCartProduct({ stock: 2 });
    lowStock.items[0]!.product = lowStockProduct;
    lowStock.groups[0]!.items[0]!.product = lowStockProduct;
    stubFetch(() => okEnvelope({ cart: lowStock }));
    renderWithProviders(<CartView />, { user: customer });

    expect(
      await screen.findByRole("button", {
        name: "Increase quantity of Fresh Tomatoes",
      }),
    ).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Decrease quantity of Fresh Tomatoes" }),
    ).toBeEnabled();
  });

  it("shows a low-stock hint for available items", async () => {
    const cart = cartWithQuantity(2);
    const product = makeCartProduct({ stock: 3 });
    cart.items[0]!.product = product;
    cart.groups[0]!.items[0]!.product = product;
    stubFetch(() => okEnvelope({ cart }));
    renderWithProviders(<CartView />, { user: customer });

    expect(await screen.findByText("Only 3 left in stock")).toBeInTheDocument();
  });

  it("removes an item, shows a toast and renders the empty state from the response", async () => {
    const user = userEvent.setup();
    const fetchMock = stubFetch((url, init) => {
      if (url === "/api/cart" && init.method === "GET") return okEnvelope({ cart: makeCart() });
      if (url === "/api/cart/items/product-1" && init.method === "DELETE") {
        return okEnvelope({ cart: makeEmptyCart() });
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });
    renderWithProviders(<CartView />, { user: customer });

    await user.click(
      await screen.findByRole("button", { name: "Remove Fresh Tomatoes from cart" }),
    );

    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith("Fresh Tomatoes removed from cart");
    });
    expect(
      await screen.findByText("Your basket is waiting for its first item."),
    ).toBeInTheDocument();
    const deleteCall = fetchMock.mock.calls.find(
      ([url, init]) => url === "/api/cart/items/product-1" && init?.method === "DELETE",
    );
    expect(deleteCall).toBeDefined();
  });

  it("shows the empty state with a shopping link when the cart has no items", async () => {
    stubFetch(() => okEnvelope({ cart: makeEmptyCart() }));
    renderWithProviders(<CartView />, { user: customer });

    expect(
      await screen.findByText("Your basket is waiting for its first item."),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Start shopping" })).toHaveAttribute("href", "/shop");
  });

  it("blocks checkout for unavailable lines, explains why and offers reducing to stock", async () => {
    const user = userEvent.setup();
    const fetchMock = stubFetch((url, init) => {
      if (url === "/api/cart" && init.method === "GET") {
        return okEnvelope({ cart: cartWithUnavailableItem() });
      }
      if (url === "/api/cart/items/product-2" && init.method === "PATCH") {
        return okEnvelope({ cart: makeCart() });
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });
    renderWithProviders(<CartView />, { user: customer });

    await screen.findByRole("region", { name: "Cart items from Shonali Bazar" });
    expect(screen.getByText("Only 2 left in stock.")).toBeInTheDocument();
    expect(screen.getByText("Not included in total")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Proceed to checkout" })).toBeDisabled();
    expect(
      screen.getByText("Checkout becomes available once every item in your cart is available."),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/1 item is unavailable\. Remove or adjust it to continue to checkout\./),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Reduce to 2" }));

    await waitFor(() => {
      expect(toast.success).not.toHaveBeenCalled();
      const patchCall = fetchMock.mock.calls.find(
        ([url, init]) => url === "/api/cart/items/product-2" && init?.method === "PATCH",
      );
      expect(patchCall).toBeDefined();
      expect(requestBody(patchCall![1] as RequestInit)).toEqual({ quantity: 2 });
    });
  });

  it("blocks checkout when every grouped item is unavailable and hides the reduce action for out-of-stock items", async () => {
    const unavailable = makeCartItem({
      product: makeCartProduct({ stock: 0, inStock: false }),
      quantity: 3,
      available: false,
      reason: "This product is out of stock.",
      lineSubtotal: 0,
      lineDiscount: 0,
      lineTotal: 0,
    });
    const cart: ResolvedCart = {
      items: [unavailable],
      groups: [
        makeCartGroup({
          items: [unavailable],
          summary: makeGroupSummary({
            itemCount: 3,
            subtotal: 0,
            discountTotal: 0,
            deliveryCharge: 0,
            total: 0,
          }),
        }),
      ],
      summary: {
        itemCount: 3,
        subtotal: 0,
        discountTotal: 0,
        deliveryCharge: 0,
        total: 0,
        unavailableCount: 1,
        deliveryFee: 6000,
        freeDeliveryThreshold: 150000,
      },
    };
    stubFetch(() => okEnvelope({ cart }));
    renderWithProviders(<CartView />, { user: customer });

    expect(await screen.findByText("This product is out of stock.")).toBeInTheDocument();
    expect(screen.getByText("0 available")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Reduce to/ })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Proceed to checkout" })).toBeDisabled();
    expect(
      screen.getByText("Add an available item to your cart to check out."),
    ).toBeInTheDocument();
  });

  it("groups items with a missing store under Unavailable items", async () => {
    const item: ResolvedCartItem = makeCartItem({
      product: null,
      productId: "missing-product",
      quantity: 1,
      available: false,
      reason: "This product is no longer available.",
      lineSubtotal: 0,
      lineDiscount: 0,
      lineTotal: 0,
    });
    const cart: ResolvedCart = {
      items: [item],
      groups: [
        {
          store: null,
          items: [item],
          summary: makeGroupSummary({
            itemCount: 1,
            subtotal: 0,
            discountTotal: 0,
            deliveryCharge: 0,
            total: 0,
          }),
        },
      ],
      summary: {
        itemCount: 1,
        subtotal: 0,
        discountTotal: 0,
        deliveryCharge: 0,
        total: 0,
        unavailableCount: 1,
        deliveryFee: 6000,
        freeDeliveryThreshold: 150000,
      },
    };
    stubFetch(() => okEnvelope({ cart }));
    renderWithProviders(<CartView />, { user: customer });

    const section = await screen.findByRole("region", { name: "Cart items from Unavailable items" });
    expect(within(section).getByText("Unavailable product")).toBeInTheDocument();
    expect(within(section).getByText("This product is no longer available.")).toBeInTheDocument();
  });

  it("clears the cart only after a two-step confirmation", async () => {
    const user = userEvent.setup();
    const fetchMock = stubFetch((url, init) => {
      if (url === "/api/cart" && init.method === "GET") return okEnvelope({ cart: makeCart() });
      if (url === "/api/cart" && init.method === "DELETE") {
        return okEnvelope({ cart: makeEmptyCart() });
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });
    renderWithProviders(<CartView />, { user: customer });

    await user.click(await screen.findByRole("button", { name: "Clear cart" }));
    expect(screen.getByText("Remove all items from your cart?")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Keep items" }));
    expect(screen.queryByText("Remove all items from your cart?")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Clear cart" }));
    await user.click(screen.getByRole("button", { name: "Yes, clear cart" }));

    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith("Cart cleared.");
    });
    expect(
      await screen.findByText("Your basket is waiting for its first item."),
    ).toBeInTheDocument();
    const deleteCall = fetchMock.mock.calls.find(
      ([url, init]) => url === "/api/cart" && init?.method === "DELETE",
    );
    expect(deleteCall).toBeDefined();
  });

  it("shows line errors and a toast when a quantity update fails, then refetches", async () => {
    const user = userEvent.setup();
    let cartCalls = 0;
    const fetchMock = stubFetch((url, init) => {
      if (url === "/api/cart" && init.method === "GET") {
        cartCalls += 1;
        return okEnvelope({ cart: makeCart() });
      }
      if (url === "/api/cart/items/product-1" && init.method === "PATCH") {
        return errorEnvelope(409, "INSUFFICIENT_STOCK", "Only 2 left in stock.");
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });
    renderWithProviders(<CartView />, { user: customer });

    await user.click(
      await screen.findByRole("button", { name: "Increase quantity of Fresh Tomatoes" }),
    );

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        "The requested quantity is more than the available stock.",
      );
    });
    expect(toast.error).toHaveBeenCalledWith(
      "The requested quantity is more than the available stock.",
    );
    await waitFor(() => {
      expect(cartCalls).toBeGreaterThanOrEqual(2);
    });
    expect(fetchMock).toHaveBeenCalled();
  });

  it("shows a retryable error state when the cart cannot be loaded", async () => {
    const user = userEvent.setup();
    let calls = 0;
    stubFetch(() => {
      calls += 1;
      if (calls === 1) return errorEnvelope(500, "INTERNAL_ERROR", "The cart database is down.");
      return okEnvelope({ cart: makeCart() });
    });
    renderWithProviders(<CartView />, { user: customer });

    expect(await screen.findByText("We couldn't load your cart.")).toBeInTheDocument();
    expect(screen.getByText("The cart database is down.")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByRole("link", { name: "Fresh Tomatoes" })).toBeInTheDocument();
    expect(calls).toBe(2);
  });

  it("directs expired sessions to login with a return path", async () => {
    stubFetch(() => errorEnvelope(401, "UNAUTHENTICATED", "Authentication required."));
    renderWithProviders(<CartView />, { user: customer });

    expect(await screen.findByText("Please sign in to view your cart.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Log in" })).toHaveAttribute(
      "href",
      "/login?next=%2Fcart",
    );
  });
});
