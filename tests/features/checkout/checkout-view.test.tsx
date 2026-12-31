import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CheckoutView } from "@/features/checkout/components/checkout-view";
import type { ResolvedCart } from "@/types/cart";
import type { UserProfile } from "@/types/profile";
import {
  makeAddress,
  makeCart,
  makeCheckoutPreview,
  makeOrder,
  makePayment,
  makeProfile,
  makeUser,
} from "../../fixtures/phase5";
import {
  errorEnvelope,
  okEnvelope,
  requestBody,
  stubFetch,
  type FakeResponse,
} from "../../helpers/fetch";
import { renderWithProviders } from "../../helpers/render";

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

const nav = vi.hoisted(() => ({
  replace: vi.fn(),
  refresh: vi.fn(),
  push: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    replace: nav.replace,
    refresh: nav.refresh,
    push: nav.push,
    back: vi.fn(),
    forward: vi.fn(),
    prefetch: vi.fn(),
  }),
}));

const customer = makeUser();
const originalLocation = window.location;
let assignMock: ReturnType<typeof vi.fn>;

function checkoutHandler(options: {
  cart?: ResolvedCart | "error-401" | "error-500";
  profile?: UserProfile | "error";
  onOrders?: (body: Record<string, unknown>) => FakeResponse | Promise<FakeResponse>;
}) {
  return (url: string, init: RequestInit & { method: string }) => {
    if (url === "/api/cart" && init.method === "GET") {
      if (options.cart === "error-401") {
        return errorEnvelope(401, "UNAUTHENTICATED", "Authentication required.");
      }
      if (options.cart === "error-500") {
        return errorEnvelope(500, "INTERNAL_ERROR", "The cart database is down.");
      }
      return okEnvelope({ cart: options.cart ?? makeCart() });
    }
    if (url === "/api/users/me" && init.method === "GET") {
      if (options.profile === "error") {
        return errorEnvelope(500, "INTERNAL_ERROR", "Profile unavailable.");
      }
      return okEnvelope({ user: options.profile ?? makeProfile() });
    }
    if (url === "/api/orders" && init.method === "POST" && options.onOrders) {
      return options.onOrders(requestBody(init) as Record<string, unknown>);
    }
    return errorEnvelope(404, "NOT_FOUND", `Unexpected ${init.method} ${url}`);
  };
}

async function renderReady(options: Parameters<typeof checkoutHandler>[0]) {
  stubFetch(checkoutHandler(options));
  const result = renderWithProviders(<CheckoutView />, { user: customer });
  await screen.findByRole("heading", { name: "Delivery details" });
  return result;
}

async function fillAddress(
  user: ReturnType<typeof userEvent.setup>,
  values: { name: string; phone: string; address: string; city?: string; note?: string },
) {
  const nameInput = screen.getByLabelText("Recipient name");
  await user.clear(nameInput);
  await user.type(nameInput, values.name);
  const phoneInput = screen.getByLabelText("Contact number");
  await user.clear(phoneInput);
  await user.type(phoneInput, values.phone);
  const addressInput = screen.getByLabelText("Full delivery address");
  await user.clear(addressInput);
  await user.type(addressInput, values.address);
  if (values.city !== undefined) {
    const cityInput = screen.getByLabelText(/City/);
    await user.clear(cityInput);
    await user.type(cityInput, values.city);
  }
  if (values.note !== undefined) {
    await user.type(screen.getByLabelText(/Delivery note/), values.note);
  }
}

beforeEach(() => {
  vi.clearAllMocks();
  assignMock = vi.fn();
  Object.defineProperty(window, "location", {
    configurable: true,
    writable: true,
    value: { ...originalLocation, assign: assignMock },
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  Object.defineProperty(window, "location", {
    configurable: true,
    writable: true,
    value: originalLocation,
  });
});

describe("CheckoutView", () => {
  it("shows a loading placeholder while cart and profile load", () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise(() => {})),
    );

    renderWithProviders(<CheckoutView />, { user: customer });

    expect(document.querySelector('[aria-label="Loading checkout"]')).not.toBeNull();
  });

  it("directs expired sessions to login with a return path", async () => {
    stubFetch(checkoutHandler({ cart: "error-401" }));
    renderWithProviders(<CheckoutView />, { user: customer });

    expect(await screen.findByText("Please sign in to check out.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Log in" })).toHaveAttribute(
      "href",
      "/login?next=%2Fcheckout",
    );
  });

  it("shows a retryable load error when the cart request fails", async () => {
    const user = userEvent.setup();
    let calls = 0;
    stubFetch((url, init) => {
      if (url === "/api/cart" && init.method === "GET") {
        calls += 1;
        if (calls === 1) {
          return errorEnvelope(500, "INTERNAL_ERROR", "The cart database is down.");
        }
        return okEnvelope({ cart: makeCart() });
      }
      return checkoutHandler({})(url, init);
    });
    renderWithProviders(<CheckoutView />, { user: customer });

    expect(await screen.findByText("We couldn't load checkout.")).toBeInTheDocument();
    expect(screen.getByText("The cart database is down.")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByRole("heading", { name: "Delivery details" })).toBeInTheDocument();
    expect(calls).toBe(2);
  });

  it("shows the empty-cart state with a shopping link", async () => {
    stubFetch(checkoutHandler({ cart: makeCart({ items: [], groups: [] }) }));
    renderWithProviders(<CheckoutView />, { user: customer });

    expect(await screen.findByText("Your cart is empty.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Start shopping" })).toHaveAttribute("href", "/shop");
  });

  it("warns about and blocks checkout when items are unavailable", async () => {
    const cart = makeCart();
    cart.summary.unavailableCount = 1;
    await renderReady({ cart });

    const alert = screen.getByRole("status");
    expect(within(alert).getByText("Some items need attention")).toBeInTheDocument();
    expect(alert).toHaveTextContent(
      "1 item is no longer available. Review your cart to remove or adjust it before checking out.",
    );
    expect(within(alert).getByRole("link", { name: "Review cart" })).toHaveAttribute("href", "/cart");
    expect(screen.getByRole("button", { name: "Continue to review" })).toBeDisabled();
  });

  it("prefills the default saved address and switches when another saved address is picked", async () => {
    const user = userEvent.setup();
    const home = makeAddress();
    const office = makeAddress({
      id: "addr-2",
      label: "Office",
      recipient: "Rafiq Hasan",
      phone: "+8801811000000",
      address: "Plot 7, Gulshan Avenue",
      area: "Gulshan",
      city: "Dhaka",
      postcode: "1212",
      isDefault: false,
    });
    await renderReady({ profile: makeProfile({ addresses: [home, office] }) });

    expect(screen.getByRole("heading", { name: "Saved addresses" })).toBeInTheDocument();
    const homeRadio = screen.getByRole("radio", { name: /Home/ });
    expect(homeRadio).toBeChecked();
    expect(screen.getByRole("radio", { name: /Office/ })).not.toBeChecked();
    await waitFor(() => {
      expect(screen.getByLabelText("Recipient name")).toHaveValue("Ayesha Rahman");
    });
    expect(screen.getByLabelText("Full delivery address")).toHaveValue(
      "House 12, Road 5, Dhanmondi",
    );
    expect(screen.getByText(/Fields are pre-filled from your saved address/)).toBeInTheDocument();

    await user.click(screen.getByRole("radio", { name: /Office/ }));
    expect(screen.getByRole("radio", { name: /Office/ })).toBeChecked();
    await waitFor(() => {
      expect(screen.getByLabelText("Recipient name")).toHaveValue("Rafiq Hasan");
    });
    expect(screen.getByLabelText("Contact number")).toHaveValue("+8801811000000");
    expect(screen.getByLabelText("Full delivery address")).toHaveValue("Plot 7, Gulshan Avenue");
  });

  it("validates the delivery address before requesting a preview", async () => {
    const user = userEvent.setup();
    const fetchMock = stubFetch(checkoutHandler({}));
    renderWithProviders(<CheckoutView />, { user: customer });
    await screen.findByRole("heading", { name: "Delivery details" });

    await user.clear(screen.getByLabelText("Recipient name"));
    await user.clear(screen.getByLabelText("Contact number"));
    await user.click(screen.getByRole("button", { name: "Continue to review" }));

    expect(await screen.findByText("Recipient name must be at least 2 characters.")).toBeInTheDocument();
    expect(screen.getByText("Enter a valid contact number.")).toBeInTheDocument();
    expect(screen.getByText("Delivery address must be at least 5 characters.")).toBeInTheDocument();
    expect(
      fetchMock.mock.calls.some(([url]) => url === "/api/orders"),
    ).toBe(false);
  });

  it("submits a preview and shows Stripe as unavailable until configured", async () => {
    const user = userEvent.setup();
    let previewBody: Record<string, unknown> | null = null;
    const fetchMock = stubFetch(
      checkoutHandler({
        profile: makeProfile({
          addresses: [
            makeAddress({
              recipient: "Ayesha Rahman",
              phone: "+8801711000000",
              address: "House 12, Road 5, Dhanmondi",
              city: "Dhaka",
            }),
          ],
        }),
        onOrders: (body) => {
          if (body.mode === "preview") {
            previewBody = body;
            return okEnvelope({
              preview: makeCheckoutPreview({
                deliveryAddress: {
                  name: "Ayesha Rahman",
                  phone: "+8801711000000",
                  address: "House 12, Road 5, Dhanmondi",
                  city: "Dhaka",
                },
              }),
            });
          }
          return errorEnvelope(500, "UNEXPECTED", "Should not place the order");
        },
      }),
    );
    renderWithProviders(<CheckoutView />, { user: customer });
    await screen.findByRole("heading", { name: "Delivery details" });
    await waitFor(() => {
      expect(screen.getByLabelText("Recipient name")).toHaveValue("Ayesha Rahman");
    });

    await user.click(screen.getByRole("button", { name: "Continue to review" }));

    expect(await screen.findByRole("heading", { name: "Items in this order" })).toBeInTheDocument();
    expect(previewBody).toEqual({
      mode: "preview",
      paymentMethod: "cod",
      deliveryAddress: {
        name: "Ayesha Rahman",
        phone: "+8801711000000",
        address: "House 12, Road 5, Dhanmondi",
        city: "Dhaka",
      },
    });
    const previewCall = fetchMock.mock.calls.find(([url]) => url === "/api/orders");
    expect((previewCall?.[1] as RequestInit).method).toBe("POST");

    const review = screen.getByRole("region", { name: "Review items from Shonali Bazar" });
    const reviewScope = within(review);
    expect(reviewScope.getByText("Fresh Tomatoes")).toBeInTheDocument();
    expect(reviewScope.getByText("2 × ৳52 · 1 kg")).toBeInTheDocument();
    expect(reviewScope.getByText("৳104")).toBeInTheDocument();
    expect(reviewScope.getByText("Subtotal").nextElementSibling).toHaveTextContent("৳120");
    expect(reviewScope.getByText("Delivery").nextElementSibling).toHaveTextContent("৳60");
    expect(reviewScope.getByText("Store total").nextElementSibling).toHaveTextContent("৳164");

    const addressSection = screen
      .getByRole("heading", { name: "Delivery address" })
      .closest("section") as HTMLElement;
    expect(within(addressSection).getByText("Ayesha Rahman")).toBeInTheDocument();
    expect(within(addressSection).getByText("+8801711000000")).toBeInTheDocument();
    expect(
      within(addressSection).getByText("House 12, Road 5, Dhanmondi"),
    ).toBeInTheDocument();
    expect(within(addressSection).getByText("Dhaka")).toBeInTheDocument();

    const codRadio = screen.getByRole("radio", { name: /Cash on delivery/ });
    const stripeRadio = screen.getByRole("radio", { name: /Online payment \(Stripe\)/ });
    expect(codRadio).toBeChecked();
    expect(stripeRadio).toBeDisabled();
    const stripeLabel = stripeRadio.closest("label");
    expect(stripeLabel).not.toBeNull();
    expect(within(stripeLabel as HTMLElement).getByText("Not configured")).toBeInTheDocument();
    expect(
      within(stripeLabel as HTMLElement).getByText(
        "Stripe isn't configured on this server yet. Set STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET to enable it.",
      ),
    ).toBeInTheDocument();

    expect(screen.getByRole("button", { name: "Place order · ৳164" })).toBeInTheDocument();
    const aside = within(screen.getByRole("complementary", { name: "Order summary" }));
    expect(aside.getByText("Total").nextElementSibling).toHaveTextContent("৳164");
    expect(aside.getByText(/Pay in cash when your order arrives/)).toBeInTheDocument();
  });

  it("includes an optional trimmed city and note in the preview payload", async () => {
    const user = userEvent.setup();
    let previewBody: Record<string, unknown> | null = null;
    stubFetch(
      checkoutHandler({
        onOrders: (body) => {
          previewBody = body;
          return okEnvelope({ preview: makeCheckoutPreview() });
        },
      }),
    );
    renderWithProviders(<CheckoutView />, { user: customer });
    await screen.findByRole("heading", { name: "Delivery details" });

    await fillAddress(user, {
      name: "  Ayesha Rahman ",
      phone: " +8801711000000 ",
      address: " House 12, Road 5, Dhanmondi ",
      city: " Chattogram ",
      note: " Call before arriving ",
    });
    await user.click(screen.getByRole("button", { name: "Continue to review" }));

    expect(await screen.findByRole("heading", { name: "Items in this order" })).toBeInTheDocument();
    expect(previewBody).toEqual({
      mode: "preview",
      paymentMethod: "cod",
      deliveryAddress: {
        name: "Ayesha Rahman",
        phone: "+8801711000000",
        address: "House 12, Road 5, Dhanmondi",
        city: "Chattogram",
        note: "Call before arriving",
      },
    });
  });

  it("places a cash-on-delivery order, clears caches and navigates to the order detail", async () => {
    const user = userEvent.setup();
    const bodies: Array<Record<string, unknown>> = [];
    stubFetch(
      checkoutHandler({
        onOrders: (body) => {
          bodies.push(body);
          if (body.mode === "preview") return okEnvelope({ preview: makeCheckoutPreview() });
          return okEnvelope({
            orders: [makeOrder()],
            payment: makePayment(),
            paymentUrl: null,
          });
        },
      }),
    );
    const { queryClient } = renderWithProviders(<CheckoutView />, { user: customer });
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");
    await screen.findByRole("heading", { name: "Delivery details" });

    await fillAddress(user, {
      name: "Ayesha Rahman",
      phone: "+8801711000000",
      address: "House 12, Road 5, Dhanmondi",
    });
    await user.click(screen.getByRole("button", { name: "Continue to review" }));
    await screen.findByRole("heading", { name: "Items in this order" });
    await user.click(screen.getByRole("button", { name: "Place order · ৳164" }));

    await waitFor(() => {
      expect(nav.replace).toHaveBeenCalledWith("/dashboard/orders/order-1?placed=1");
    });
    expect(nav.refresh).toHaveBeenCalledTimes(1);
    expect(toast.success).toHaveBeenCalledWith("Order placed successfully.");
    expect(bodies).toHaveLength(2);
    expect(bodies[1]).toEqual({
      mode: "place",
      paymentMethod: "cod",
      deliveryAddress: {
        name: "Ayesha Rahman",
        phone: "+8801711000000",
        address: "House 12, Road 5, Dhanmondi",
        city: "Dhaka",
      },
    });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ["cart"] });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ["orders"] });
    expect(assignMock).not.toHaveBeenCalled();
  });

  it("enables Stripe when configured and redirects to Stripe Checkout", async () => {
    const user = userEvent.setup();
    const bodies: Array<Record<string, unknown>> = [];
    const paymentUrl = "https://checkout.stripe.com/c/pay/cs_test_checkout";
    stubFetch(
      checkoutHandler({
        onOrders: (body) => {
          bodies.push(body);
          if (body.mode === "preview") {
            return okEnvelope({
              preview: makeCheckoutPreview({
                paymentOptions: { cod: true, stripe: true },
              }),
            });
          }
          return okEnvelope({
            orders: [makeOrder({ paymentMethod: "stripe" })],
            payment: makePayment({ method: "stripe", provider: "stripe" }),
            paymentUrl,
          });
        },
      }),
    );
    renderWithProviders(<CheckoutView />, { user: customer });
    await screen.findByRole("heading", { name: "Delivery details" });

    await fillAddress(user, {
      name: "Ayesha Rahman",
      phone: "+8801711000000",
      address: "House 12, Road 5, Dhanmondi",
    });
    await user.click(screen.getByRole("button", { name: "Continue to review" }));
    await screen.findByRole("heading", { name: "Items in this order" });

    const stripeRadio = screen.getByRole("radio", { name: /Online payment \(Stripe\)/ });
    const stripeLabel = stripeRadio.closest("label");
    expect(stripeRadio).toBeEnabled();
    expect(stripeLabel).not.toBeNull();
    expect(within(stripeLabel as HTMLElement).queryByText("Not configured")).not.toBeInTheDocument();
    await user.click(stripeRadio);
    expect(stripeRadio).toBeChecked();
    expect(
      screen.getByText(/You'll be redirected to Stripe Checkout to pay securely/),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Place order · ৳164" }));
    await waitFor(() => {
      expect(assignMock).toHaveBeenCalledWith(paymentUrl);
    });
    expect(bodies[1]).toMatchObject({ mode: "place", paymentMethod: "stripe" });
    expect(toast.success).toHaveBeenCalledWith("Order placed successfully.");
    expect(nav.replace).not.toHaveBeenCalled();
  });

  it("returns to the address step from the review screen", async () => {
    const user = userEvent.setup();
    stubFetch(
      checkoutHandler({
        onOrders: () => okEnvelope({ preview: makeCheckoutPreview() }),
      }),
    );
    renderWithProviders(<CheckoutView />, { user: customer });
    await screen.findByRole("heading", { name: "Delivery details" });
    await fillAddress(user, {
      name: "Ayesha Rahman",
      phone: "+8801711000000",
      address: "House 12, Road 5, Dhanmondi",
    });
    await user.click(screen.getByRole("button", { name: "Continue to review" }));
    await screen.findByRole("heading", { name: "Items in this order" });

    await user.click(screen.getByRole("button", { name: "Edit address" }));
    expect(await screen.findByRole("heading", { name: "Delivery details" })).toBeInTheDocument();
    expect(screen.getByLabelText("Recipient name")).toHaveValue("Ayesha Rahman");
  });

  it("shows explicit cart-state errors and links from a failed preview", async () => {
    const user = userEvent.setup();
    let mode: "empty" | "unavailable" = "empty";
    stubFetch(
      checkoutHandler({
        onOrders: () => {
          if (mode === "empty") {
            return errorEnvelope(409, "CART_EMPTY", "Cart is empty.");
          }
          return errorEnvelope(409, "CART_ITEMS_UNAVAILABLE", "Items unavailable.");
        },
      }),
    );
    renderWithProviders(<CheckoutView />, { user: customer });
    await screen.findByRole("heading", { name: "Delivery details" });

    await fillAddress(user, {
      name: "Ayesha Rahman",
      phone: "+8801711000000",
      address: "House 12, Road 5, Dhanmondi",
    });
    await user.click(screen.getByRole("button", { name: "Continue to review" }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(
      "Your cart is empty. Add at least one item before checking out.",
    );
    expect(within(alert).getByRole("link", { name: "Browse products" })).toHaveAttribute(
      "href",
      "/shop",
    );
    expect(screen.getByRole("heading", { name: "Delivery details" })).toBeInTheDocument();

    mode = "unavailable";
    await user.click(screen.getByRole("button", { name: "Continue to review" }));
    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Some items in your cart are no longer available. Review your cart and try again.",
      );
    });
    expect(within(screen.getByRole("alert")).getByRole("link", { name: "Review cart" })).toHaveAttribute(
      "href",
      "/cart",
    );
  });

  it("redirects to login when the preview request reports an expired session", async () => {
    const user = userEvent.setup();
    stubFetch(
      checkoutHandler({
        onOrders: () => errorEnvelope(401, "UNAUTHENTICATED", "Authentication required."),
      }),
    );
    renderWithProviders(<CheckoutView />, { user: customer });
    await screen.findByRole("heading", { name: "Delivery details" });
    await fillAddress(user, {
      name: "Ayesha Rahman",
      phone: "+8801711000000",
      address: "House 12, Road 5, Dhanmondi",
    });
    await user.click(screen.getByRole("button", { name: "Continue to review" }));

    await waitFor(() => {
      expect(nav.replace).toHaveBeenCalledWith("/login?next=%2Fcheckout");
    });
  });

  it("explains PAYMENT_NOT_CONFIGURED and PAYMENT_INIT_FAILED failures when placing an order", async () => {
    const user = userEvent.setup();
    let failure: "not-configured" | "init-failed" = "not-configured";
    stubFetch(
      checkoutHandler({
        onOrders: (body) => {
          if (body.mode === "preview") {
            return okEnvelope({
              preview: makeCheckoutPreview({
                paymentOptions: { cod: true, stripe: true },
              }),
            });
          }
          if (failure === "not-configured") {
            return errorEnvelope(503, "PAYMENT_NOT_CONFIGURED", "Stripe not configured.");
          }
          return errorEnvelope(502, "PAYMENT_INIT_FAILED", "Gateway init failed.");
        },
      }),
    );
    renderWithProviders(<CheckoutView />, { user: customer });
    await screen.findByRole("heading", { name: "Delivery details" });
    await fillAddress(user, {
      name: "Ayesha Rahman",
      phone: "+8801711000000",
      address: "House 12, Road 5, Dhanmondi",
    });
    await user.click(screen.getByRole("button", { name: "Continue to review" }));
    await screen.findByRole("heading", { name: "Items in this order" });

    await user.click(screen.getByRole("radio", { name: /Online payment \(Stripe\)/ }));
    await user.click(screen.getByRole("button", { name: "Place order · ৳164" }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(
      "Online payments aren't configured on this server yet. Choose cash on delivery.",
    );
    expect(alert).toHaveTextContent("Choose Cash on delivery below to place your order.");
    expect(nav.replace).not.toHaveBeenCalled();

    failure = "init-failed";
    await user.click(screen.getByRole("button", { name: "Place order · ৳164" }));
    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        "We couldn't start the online payment and no order was placed. Please try again or choose cash on delivery.",
      );
    });
  });
});
