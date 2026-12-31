import { expect, test } from "@playwright/test";

import {
  collectPageErrors,
  E2E_BASE_URL,
  expectNoHorizontalOverflow,
  expectNoSeriousAxeViolations,
  readDefinitionList,
  registerCustomer,
} from "./helpers";

test.describe("Checkout and orders", () => {
  test("a customer places a COD order, sees the order timeline and dashboard, then cancels it", async ({
    page,
  }) => {
    const errors = collectPageErrors(page);
    await registerCustomer(page, "e2e.checkout.cod");

    // Add two Fresh Tomatoes from the product detail page.
    await page.goto("/products/fresh-tomatoes");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Fresh Tomatoes");
    await page.getByRole("button", { name: "Increase quantity" }).click();
    await expect(page.locator("#purchase-quantity:visible")).toHaveValue("2");
    await page.getByRole("button", { name: "Add to cart", exact: true }).click();
    await expect(page.getByText("Added 2 × Fresh Tomatoes to your cart")).toBeVisible();

    await page.goto("/checkout");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Checkout");
    const steps = page.locator('ol[aria-label="Checkout steps"]');
    await expect(steps).toContainText("Delivery details");
    await expect(steps).toContainText("Review & payment");
    await expect(page.locator('ol[aria-label="Checkout steps"] [aria-current="step"]')).toContainText(
      "Delivery details",
    );
    await expect(
      page.getByText("Tell us who receives the order and where to deliver it."),
    ).toBeVisible();
    await expect(page.locator("#checkout-name")).toHaveValue("E2E Shopper");
    await expect(page.locator("#checkout-city")).toHaveValue("Dhaka");
    await expect(page.getByRole("link", { name: "Back to cart" })).toHaveAttribute("href", "/cart");

    await page.locator("#checkout-name").fill("Ayesha Rahman");
    await page.locator("#checkout-phone").fill("+8801711000101");
    await page.locator("#checkout-address").fill("House 12, Road 5, Dhanmondi");
    await page.locator("#checkout-note").fill("Call before arriving");
    await page.getByRole("button", { name: "Continue to review" }).click();

    // Review step: delivery address, server-priced items, payment options and totals.
    const deliverySection = page
      .locator("section")
      .filter({ has: page.locator("h2", { hasText: /^Delivery address$/ }) });
    await expect(deliverySection.getByRole("heading", { level: 2 })).toHaveText(
      "Delivery address",
    );
    await expect(deliverySection).toContainText("Ayesha Rahman");
    await expect(deliverySection).toContainText("+8801711000101");
    await expect(deliverySection).toContainText("House 12, Road 5, Dhanmondi");
    await expect(deliverySection).toContainText("Dhaka · Call before arriving");

    await expect(page.getByRole("heading", { level: 2, name: "Items in this order" })).toBeVisible();
    const reviewCard = page.locator('section[aria-label="Review items from Shonali Bazar"]');
    await expect(reviewCard).toContainText("Fresh Tomatoes");
    await expect(reviewCard).toContainText("2 × ৳52 · 1 kg");
    await expect(reviewCard).toContainText("৳104");
    expect(await readDefinitionList(reviewCard.locator("dl"))).toEqual({
      Subtotal: "৳120",
      Delivery: "৳60",
      "Store total": "৳164",
    });

    const summary = page.locator('aside[aria-label="Order summary"]');
    expect(await readDefinitionList(summary.locator("dl"))).toEqual({
      Items: "2",
      Subtotal: "৳120",
      Discounts: "-৳16",
      Delivery: "৳60",
      Total: "৳164",
    });

    await expect(page.getByRole("heading", { level: 2, name: "Payment method" })).toBeVisible();
    await expect(page.getByRole("radio", { name: /^Cash on delivery/ })).toBeChecked();
    const stripeRadio = page.getByRole("radio", { name: /^Online payment \(Stripe\)/ });
    await expect(stripeRadio).toBeDisabled();
    await expect(page.getByText("Not configured", { exact: true })).toHaveCount(1);
    await expect(page.locator("#stripe-unavailable-note")).toHaveText(
      "Stripe isn't configured on this server yet. Set STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET to enable it.",
    );
    await expect(page.getByRole("button", { name: "Place order · ৳164" })).toBeVisible();

    await expectNoHorizontalOverflow(page);
    await expectNoSeriousAxeViolations(page, "checkout review");

    // Editing the address returns to the form with the entered values intact.
    await page.getByRole("button", { name: "Edit address" }).click();
    await expect(page.locator("#checkout-name")).toHaveValue("Ayesha Rahman");
    await expect(page.locator("#checkout-phone")).toHaveValue("+8801711000101");
    await expect(page.locator("#checkout-address")).toHaveValue("House 12, Road 5, Dhanmondi");
    await expect(page.locator("#checkout-note")).toHaveValue("Call before arriving");
    await page.getByRole("button", { name: "Continue to review" }).click();

    await page.getByRole("button", { name: "Place order · ৳164" }).click();
    await expect(page).toHaveURL(/\/dashboard\/orders\/[a-f0-9]{24}\?placed=1$/);
    const orderId = new URL(page.url()).pathname.split("/").pop() ?? "";
    expect(orderId).toMatch(/^[a-f0-9]{24}$/);

    const orderNumber = (await page.getByRole("heading", { level: 1 }).textContent())?.trim() ?? "";
    expect(orderNumber).toMatch(/^ORD-[0-9A-F]{16}$/);

    const placedAlert = page
      .locator('[role="status"]')
      .filter({ hasText: "Order placed successfully!" })
      .first();
    await expect(placedAlert).toBeVisible();
    await expect(placedAlert).toContainText(
      "Your order is placed. Pay ৳164 in cash when your delivery arrives.",
    );

    // Delivery details and timeline.
    await expect(deliverySection).toContainText("Ayesha Rahman");
    await expect(deliverySection).toContainText("+8801711000101");
    await expect(deliverySection).toContainText("House 12, Road 5, Dhanmondi");
    await expect(deliverySection).toContainText("Dhaka");
    await expect(deliverySection).toContainText("Delivery note: Call before arriving");

    const timeline = page.locator('section[aria-labelledby="order-timeline-heading"]');
    await expect(timeline.getByRole("heading", { level: 2 })).toHaveText("Order timeline");
    const firstEvent = timeline.locator("ol > li").first();
    await expect(firstEvent).toContainText("Pending");
    await expect(firstEvent).toContainText("Current");

    // Pending COD payment: unpaid order, pending payment and no retry/status link yet.
    const paymentSection = page.locator("aside section").filter({ hasText: "Payment number" });
    await expect(paymentSection.getByText("Cash on delivery", { exact: true })).toBeVisible();
    await expect(paymentSection.getByText("Unpaid", { exact: true })).toBeVisible();
    await expect(paymentSection.getByText("Pending", { exact: true })).toBeVisible();
    await expect(
      paymentSection.getByText("Pay ৳164 in cash to the rider when your order arrives."),
    ).toBeVisible();
    const paymentInfo = await readDefinitionList(paymentSection.locator("dl"));
    expect(paymentInfo["Payment number"]).toMatch(/^PAY-[0-9A-F]{20}$/);
    expect(paymentInfo.Amount).toBe("৳164");
    const paymentNumber = paymentInfo["Payment number"] ?? "";
    await expect(paymentSection.getByRole("link", { name: "View payment status" })).toHaveCount(0);
    await expectNoHorizontalOverflow(page);

    // Cancel the pending order with a reason.
    await page.getByRole("button", { name: "Cancel order" }).click();
    const cancelPanel = page.getByRole("group", { name: `Cancel order ${orderNumber}` });
    await expect(cancelPanel).toBeVisible();
    await page.locator(`#cancel-reason-${orderId}`).fill("Changed my mind");
    await cancelPanel.getByRole("button", { name: "Yes, cancel order" }).click();

    await expect(page.getByText(`Order ${orderNumber} cancelled.`)).toBeVisible();
    await expect(cancelPanel).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Cancel order" })).toHaveCount(0);
    await expect(
      timeline.getByText("Cancelled by you. Reason: Changed my mind"),
    ).toBeVisible();
    const lastEvent = timeline.locator("ol > li").last();
    await expect(lastEvent).toContainText("Cancelled");
    await expect(lastEvent).toContainText("Current");

    // Cancelling a pending COD order also cancels its payment and exposes the status link.
    await expect(paymentSection.getByText("Unpaid", { exact: true })).toBeVisible();
    await expect(paymentSection.getByText("Cancelled", { exact: true })).toBeVisible();
    await expect(paymentSection.getByRole("link", { name: "View payment status" })).toHaveAttribute(
      "href",
      `/checkout/payment/cancel?payment=${paymentNumber}`,
    );

    await page.getByRole("link", { name: "Back to orders" }).click();
    await expect(page).toHaveURL(/\/dashboard\/orders$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Order history");

    const orderCard = page.locator('article[aria-label^="Checkout placed"]');
    await expect(orderCard).toHaveCount(1);
    await expect(orderCard).toContainText(orderNumber);
    await expect(orderCard.getByRole("link", { name: `View order ${orderNumber}` })).toHaveAttribute(
      "href",
      `/dashboard/orders/${orderId}`,
    );
    await expect(orderCard.getByRole("button", { name: "Cancel order" })).toHaveCount(0);
    await expect(orderCard.getByText("Cancelled", { exact: true }).first()).toBeVisible();
    await expectNoHorizontalOverflow(page);

    // Dashboard overview reflects the cancelled order and links to its detail.
    await page
      .getByRole("navigation", { name: "Dashboard" })
      .getByRole("link", { name: "Overview" })
      .click();
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Welcome back, E2E");

    const statCards = page.locator('section[aria-label="Order statistics"] > div');
    await expect(statCards).toHaveCount(4);
    const stats = await statCards.evaluateAll((cards) =>
      cards.map((card) => {
        const paragraphs = Array.from(card.querySelectorAll(":scope > p")).map(
          (paragraph) => (paragraph.textContent ?? "").trim(),
        );
        return { value: paragraphs[0] ?? "", label: paragraphs[1] ?? "" };
      }),
    );
    expect(stats).toEqual([
      { value: "1", label: "Total orders" },
      { value: "0", label: "In progress" },
      { value: "0", label: "Delivered" },
      { value: "1", label: "Cancelled" },
    ]);

    const recent = page.locator('section[aria-labelledby="recent-orders-heading"]');
    await expect(recent.getByRole("heading", { level: 2 })).toHaveText("Recent orders");
    await expect(recent).toContainText(orderNumber);
    await expect(recent.getByRole("link", { name: `View order ${orderNumber}` })).toHaveAttribute(
      "href",
      `/dashboard/orders/${orderId}`,
    );
    await expectNoHorizontalOverflow(page);
    expect(errors).toEqual([]);
  });

  test("saved addresses prefill checkout, switch the delivery details and drop area/postcode from the order", async ({
    page,
  }) => {
    const errors = collectPageErrors(page);
    await registerCustomer(page, "e2e.checkout.saved");

    const addressResponse = await page.request.patch(
      new URL("/api/users/me/addresses", E2E_BASE_URL).toString(),
      {
        data: {
          addresses: [
            {
              label: "Home",
              recipient: "Ayesha Rahman",
              phone: "+8801711000301",
              address: "House 12, Road 5, Dhanmondi",
              area: "Dhanmondi",
              city: "Dhaka",
              postcode: "1209",
              isDefault: true,
            },
            {
              label: "Office",
              recipient: "Ayesha Office",
              phone: "+8801711000302",
              address: "Level 4, Gulshan Avenue",
              area: "Gulshan 2",
              city: "Dhaka",
              postcode: "1212",
              isDefault: false,
            },
          ],
        },
      },
    );
    expect(addressResponse.status(), await addressResponse.text()).toBe(200);

    await page.goto("/products/fresh-tomatoes");
    await page.getByRole("button", { name: "Add to cart", exact: true }).click();
    await expect(page.getByText("Added 1 × Fresh Tomatoes to your cart")).toBeVisible();

    await page.goto("/checkout");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Checkout");
    const savedSection = page.locator('section[aria-labelledby="saved-address-heading"]');
    await expect(savedSection.getByRole("heading", { level: 2 })).toHaveText("Saved addresses");
    await expect(savedSection).toContainText("Ayesha Rahman · +8801711000301");
    await expect(savedSection).toContainText(
      "House 12, Road 5, Dhanmondi, Dhanmondi, Dhaka 1209",
    );
    await expect(savedSection).toContainText("Ayesha Office · +8801711000302");
    await expect(savedSection).toContainText("Level 4, Gulshan Avenue, Gulshan 2, Dhaka 1212");

    const savedGroup = page.getByRole("radiogroup", { name: "Saved addresses" });
    const homeRadio = savedGroup.getByRole("radio", { name: /^Home/ });
    const officeRadio = savedGroup.getByRole("radio", { name: /^Office/ });
    await expect(homeRadio).toBeChecked();
    await expect(officeRadio).not.toBeChecked();
    await expect(
      page.getByText("Fields are pre-filled from your saved address. Changes apply to this order only."),
    ).toBeVisible();
    await expect(page.locator("#checkout-name")).toHaveValue("Ayesha Rahman");
    await expect(page.locator("#checkout-phone")).toHaveValue("+8801711000301");
    await expect(page.locator("#checkout-address")).toHaveValue("House 12, Road 5, Dhanmondi");
    await expect(page.locator("#checkout-city")).toHaveValue("Dhaka");

    await expectNoHorizontalOverflow(page);

    // Selecting the non-default saved address rewrites the delivery fields.
    await officeRadio.check();
    await expect(officeRadio).toBeChecked();
    await expect(page.locator("#checkout-name")).toHaveValue("Ayesha Office");
    await expect(page.locator("#checkout-phone")).toHaveValue("+8801711000302");
    await expect(page.locator("#checkout-address")).toHaveValue("Level 4, Gulshan Avenue");
    await expect(page.locator("#checkout-city")).toHaveValue("Dhaka");

    await page.getByRole("button", { name: "Continue to review" }).click();
    const deliverySection = page
      .locator("section")
      .filter({ has: page.locator("h2", { hasText: /^Delivery address$/ }) });
    await expect(deliverySection).toContainText("Ayesha Office");
    await expect(deliverySection).toContainText("+8801711000302");
    await expect(deliverySection).toContainText("Level 4, Gulshan Avenue");
    await expect(deliverySection).toContainText("Dhaka");
    // Area and postcode are saved-address helpers, not part of the order address.
    await expect(deliverySection).not.toContainText("Gulshan 2");
    await expect(deliverySection).not.toContainText("1212");

    const summary = page.locator('aside[aria-label="Order summary"]');
    expect(await readDefinitionList(summary.locator("dl"))).toEqual({
      Items: "1",
      Subtotal: "৳60",
      Discounts: "-৳8",
      Delivery: "৳60",
      Total: "৳112",
    });
    await expect(page.getByRole("button", { name: "Place order · ৳112" })).toBeVisible();
    await expectNoHorizontalOverflow(page);
    await expectNoSeriousAxeViolations(page, "checkout review with saved address");

    // Going back keeps the chosen address selected.
    await page.getByRole("button", { name: "Edit address" }).click();
    await expect(officeRadio).toBeChecked();
    await expect(page.locator("#checkout-phone")).toHaveValue("+8801711000302");
    await page.getByRole("button", { name: "Continue to review" }).click();

    await page.getByRole("button", { name: "Place order · ৳112" }).click();
    await expect(page).toHaveURL(/\/dashboard\/orders\/[a-f0-9]{24}\?placed=1$/);
    await expect(
      page.getByText("Your order is placed. Pay ৳112 in cash when your delivery arrives."),
    ).toBeVisible();

    const orderDelivery = page
      .locator("section")
      .filter({ has: page.locator("h2", { hasText: /^Delivery address$/ }) });
    await expect(orderDelivery).toContainText("Ayesha Office");
    await expect(orderDelivery).toContainText("+8801711000302");
    await expect(orderDelivery).toContainText("Level 4, Gulshan Avenue");
    await expect(orderDelivery).toContainText("Dhaka");
    await expect(orderDelivery).not.toContainText("Gulshan 2");
    await expect(orderDelivery).not.toContainText("1212");
    await expectNoHorizontalOverflow(page);

    expect(errors).toEqual([]);
  });

  test("online payment is reported as unconfigured before any cart or stock mutation", async ({
    page,
  }) => {
    const errors = collectPageErrors(page);
    await registerCustomer(page, "e2e.checkout.online");

    const productResponse = await page.request.get(
      new URL("/api/products/fresh-tomatoes", E2E_BASE_URL).toString(),
    );
    expect(productResponse.status(), await productResponse.text()).toBe(200);
    const productBody = (await productResponse.json()) as {
      data: { product: { id: string } };
    };
    const productId = productBody.data.product.id;

    const cartAddResponse = await page.request.post(
      new URL("/api/cart/items", E2E_BASE_URL).toString(),
      { data: { productId, quantity: 1 } },
    );
    expect(cartAddResponse.status(), await cartAddResponse.text()).toBe(200);
    const cartAddBody = (await cartAddResponse.json()) as {
      data: { cart: { summary: { total: number; itemCount: number } } };
    };
    expect(cartAddBody.data.cart.summary.itemCount).toBe(1);
    expect(cartAddBody.data.cart.summary.total).toBe(11200);

    const deliveryAddress = {
      name: "Ayesha Rahman",
      phone: "+8801711000101",
      address: "House 12, Road 5, Dhanmondi",
      city: "Dhaka",
    };

    const previewResponse = await page.request.post(
      new URL("/api/orders", E2E_BASE_URL).toString(),
      { data: { mode: "preview", paymentMethod: "stripe", deliveryAddress } },
    );
    expect(previewResponse.status(), await previewResponse.text()).toBe(200);
    const previewBody = (await previewResponse.json()) as {
      data: {
        preview: {
          paymentMethod: string;
          paymentOptions: { cod: boolean; stripe: boolean };
          summary: { total: number };
        };
      };
    };
    expect(previewBody.data.preview.paymentMethod).toBe("stripe");
    expect(previewBody.data.preview.paymentOptions).toEqual({
      cod: true,
      stripe: false,
    });
    expect(previewBody.data.preview.summary.total).toBe(11200);

    const placeResponse = await page.request.post(
      new URL("/api/orders", E2E_BASE_URL).toString(),
      { data: { mode: "place", paymentMethod: "stripe", deliveryAddress } },
    );
    expect(placeResponse.status()).toBe(503);
    const placeBody = (await placeResponse.json()) as {
      success: boolean;
      error: { code: string };
    };
    expect(placeBody).toMatchObject({
      success: false,
      error: { code: "PAYMENT_NOT_CONFIGURED" },
    });

    // The failed online placement leaves the cart untouched and creates no order.
    const cartResponse = await page.request.get(
      new URL("/api/cart", E2E_BASE_URL).toString(),
    );
    expect(cartResponse.status()).toBe(200);
    const cartBody = (await cartResponse.json()) as {
      data: {
        cart: {
          items: Array<{ quantity: number; product?: { slug: string } | null }>;
          summary: { total: number };
        };
      };
    };
    expect(cartBody.data.cart.items).toHaveLength(1);
    expect(cartBody.data.cart.items[0]?.quantity).toBe(1);
    expect(cartBody.data.cart.items[0]?.product?.slug).toBe("fresh-tomatoes");
    expect(cartBody.data.cart.summary.total).toBe(11200);

    const ordersResponse = await page.request.get(
      new URL("/api/orders", E2E_BASE_URL).toString(),
    );
    expect(ordersResponse.status()).toBe(200);
    const ordersBody = (await ordersResponse.json()) as { data: { groups: unknown[] } };
    expect(ordersBody.data.groups).toEqual([]);

    expect(errors).toEqual([]);
  });
});
