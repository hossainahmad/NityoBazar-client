import { expect, test } from "@playwright/test";

import {
  collectPageErrors,
  E2E_BASE_URL,
  expectNoHorizontalOverflow,
  expectNoSeriousAxeViolations,
  registerCustomer,
} from "./helpers";

type CreatedOrderPayload = {
  orders: Array<{ id: string; orderNumber: string; total: number }>;
  payment: {
    paymentNumber: string;
    amount: number;
    status: string;
    method: string;
  };
  paymentUrl: string | null;
};

test.describe("Payment results", () => {
  test("payment result pages require a reference, reject unknown payments and never trust browser outcomes", async ({
    page,
  }) => {
    await registerCustomer(page, "e2e.payment.result");

    const productResponse = await page.request.get(
      new URL("/api/products/fresh-tomatoes", E2E_BASE_URL).toString(),
    );
    expect(productResponse.status(), await productResponse.text()).toBe(200);
    const productBody = (await productResponse.json()) as { data: { product: { id: string } } };

    const cartResponse = await page.request.post(
      new URL("/api/cart/items", E2E_BASE_URL).toString(),
      { data: { productId: productBody.data.product.id, quantity: 1 } },
    );
    expect(cartResponse.status(), await cartResponse.text()).toBe(200);

    const orderResponse = await page.request.post(
      new URL("/api/orders", E2E_BASE_URL).toString(),
      {
        data: {
          mode: "place",
          paymentMethod: "cod",
          deliveryAddress: {
            name: "Ayesha Rahman",
            phone: "+8801711000101",
            address: "House 12, Road 5, Dhanmondi",
            city: "Dhaka",
          },
        },
      },
    );
    expect(orderResponse.status(), await orderResponse.text()).toBe(201);
    const orderBody = (await orderResponse.json()) as { data: CreatedOrderPayload };
    const created = orderBody.data;
    const order = created.orders[0];
    expect(order).toBeDefined();
    if (!order) return;
    expect(created.orders).toHaveLength(1);
    expect(order.orderNumber).toMatch(/^ORD-[0-9A-F]{16}$/);
    expect(order.total).toBe(11200);
    expect(created.payment.paymentNumber).toMatch(/^PAY-[0-9A-F]{20}$/);
    expect(created.payment.amount).toBe(11200);
    expect(created.payment.status).toBe("pending");
    expect(created.payment.method).toBe("cod");
    expect(created.paymentUrl).toBeNull();
    const paymentNumber = created.payment.paymentNumber;

    const errors = collectPageErrors(page, {
      ignoredFailedRequests: [
        { path: "/api/payments/PAY-NO-SUCH-PAY/status", status: 404 },
        { path: "/api/payments/init", status: 409 },
      ],
    });

    // Missing reference.
    await page.goto("/checkout/payment/success");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "No payment reference was provided.",
    );
    await expect(page.locator("main").getByText("Payment status", { exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: "View my orders" })).toHaveAttribute(
      "href",
      "/dashboard/orders",
    );
    await expect(page.getByRole("link", { name: "Continue shopping" })).toHaveAttribute(
      "href",
      "/shop",
    );
    await expectNoHorizontalOverflow(page);

    // Unknown / other customer's payment.
    await page.goto("/checkout/payment/success?payment=PAY-NO-SUCH-PAY");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "We couldn't find that payment.",
    );
    await expect(page.getByText("Payment not found", { exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: "Go to dashboard" })).toHaveAttribute(
      "href",
      "/dashboard",
    );
    await expectNoHorizontalOverflow(page);

    // Real pending COD payment: the verified server state is pending.
    await page.goto(`/checkout/payment/success?payment=${paymentNumber}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Confirming your payment");
    await expect(page.locator("main").getByText("Payment pending", { exact: true })).toBeVisible();
    await expect(
      page.getByText("We haven't received the gateway confirmation yet."),
    ).toBeVisible();
    await expect(page.getByText("Refreshing automatically…")).toBeVisible();

    const details = page.locator("main dl").first();
    await expect(details).toContainText("Payment number");
    await expect(details).toContainText(paymentNumber);
    await expect(details).toContainText("৳112");
    await expect(details).toContainText("Cash on delivery");
    await expect(details.getByText("Pending", { exact: true })).toBeVisible();

    const ordersSection = page.locator('section[aria-labelledby="payment-orders-heading"]');
    await expect(ordersSection.getByRole("heading", { level: 2 })).toHaveText(
      "Orders in this payment",
    );
    await expect(ordersSection).toContainText(order.orderNumber);
    await expect(ordersSection).toContainText("Shonali Bazar · ৳112");
    await expect(ordersSection.getByRole("link", { name: "View order" })).toHaveAttribute(
      "href",
      `/dashboard/orders/${order.id}`,
    );

    await expectNoHorizontalOverflow(page);
    await expectNoSeriousAxeViolations(page, "pending payment result");

    // Retrying a COD payment is rejected with an explicit, retryable explanation.
    await page.getByRole("button", { name: "Continue to payment" }).click();
    const retryAlert = page
      .getByRole("alert")
      .filter({ hasText: "This payment can no longer be retried." });
    await expect(retryAlert).toBeVisible();
    await expect(retryAlert).toContainText(
      "Check the latest status below before trying another payment.",
    );

    // Browser-returned fail/cancel pages still show the authoritative pending state.
    await page.goto(`/checkout/payment/fail?payment=${paymentNumber}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Confirming your payment");
    await expect(
      page.getByText(
        "Your browser returned from the payment page, but the server makes the final decision. Only the verified gateway status below is authoritative.",
      ),
    ).toBeVisible();
    await expect(details.getByText("Pending", { exact: true })).toBeVisible();

    await page.goto(`/checkout/payment/cancel?payment=${paymentNumber}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Confirming your payment");
    await expect(
      page.getByText(
        "Your browser returned from the cancellation page, but the server makes the final decision. Only the verified gateway status below is authoritative.",
      ),
    ).toBeVisible();
    await expect(details.getByText("Pending", { exact: true })).toBeVisible();

    expect(errors).toEqual([]);
  });
});
