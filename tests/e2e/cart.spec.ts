import { expect, test, type Page } from "@playwright/test";

import {
  collectPageErrors,
  expectNoHorizontalOverflow,
  expectNoSeriousAxeViolations,
  readDefinitionList,
  registerCustomer,
} from "./helpers";

async function addProductFromDetail(
  page: Page,
  slug: string,
  name: string,
  quantity: number,
): Promise<void> {
  await page.goto(`/products/${slug}`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);
  for (let step = 1; step < quantity; step += 1) {
    await page.getByRole("button", { name: "Increase quantity" }).click();
  }
  await expect(page.locator("#purchase-quantity:visible")).toHaveValue(String(quantity));
  await page.getByRole("button", { name: "Add to cart", exact: true }).click();
  await expect(page.getByText(`Added ${quantity} × ${name} to your cart`)).toBeVisible();
}

test.describe("Shopping cart", () => {
  test("adds from the product page, persists, updates server totals and removes the last item", async ({
    page,
  }) => {
    const errors = collectPageErrors(page);
    await registerCustomer(page, "e2e.cart.single");

    await addProductFromDetail(page, "fresh-tomatoes", "Fresh Tomatoes", 2);
    await expect(page.locator('[data-testid="cart-count"]:visible')).toHaveText("2");
    await expect(page.getByRole("link", { name: "Shopping cart, 2 items" })).toBeVisible();

    // The cart is persisted server-side and restored after a full reload.
    await page.reload();
    await expect(page.locator('[data-testid="cart-count"]:visible')).toHaveText("2");

    await page.getByRole("link", { name: "Shopping cart, 2 items" }).click();
    await expect(page).toHaveURL(/\/cart$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("My cart");

    const storeCard = page.locator('section[aria-label="Cart items from Shonali Bazar"]');
    await expect(storeCard).toBeVisible();
    await expect(storeCard.getByText("2 available", { exact: true })).toBeVisible();
    await expect(storeCard.getByRole("link", { name: "Fresh Tomatoes" })).toHaveAttribute(
      "href",
      "/products/fresh-tomatoes",
    );
    await expect(storeCard.getByText("Sold as 1 kg")).toBeVisible();
    await expect(storeCard.getByText("৳52", { exact: true })).toBeVisible();
    await expect(storeCard.locator("del").filter({ hasText: "৳60" })).toContainText(
      "Regular price ৳60",
    );
    await expect(storeCard.locator('[aria-label="Quantity of Fresh Tomatoes"]')).toHaveText("2");

    expect(await readDefinitionList(storeCard.locator("dl"))).toEqual({
      "Items subtotal": "৳120",
      Discounts: "-৳16",
      Delivery: "৳60",
      "Store total": "৳164",
    });
    await expect(
      storeCard.getByText("Add ৳1,380 more from Shonali Bazar for free delivery."),
    ).toBeVisible();
    await expect(
      storeCard.getByRole("progressbar", {
        name: "Progress toward free delivery from Shonali Bazar",
      }),
    ).toHaveAttribute("aria-valuenow", "8");

    const summary = page.locator('aside[aria-label="Order summary"]');
    expect(await readDefinitionList(summary.locator("dl"))).toEqual({
      Items: "2",
      Subtotal: "৳120",
      Discounts: "-৳16",
      Delivery: "৳60",
      Total: "৳164",
    });
    await expect(summary.getByRole("link", { name: "Proceed to checkout" })).toHaveAttribute(
      "href",
      "/checkout",
    );

    await expectNoHorizontalOverflow(page);
    await expectNoSeriousAxeViolations(page, "populated cart");

    // Increasing quantity recalculates line, store and order totals on the server.
    await storeCard.getByRole("button", { name: "Increase quantity of Fresh Tomatoes" }).click();
    await expect(storeCard.locator('[aria-label="Quantity of Fresh Tomatoes"]')).toHaveText("3");
    await expect(page.locator('[data-testid="cart-count"]:visible')).toHaveText("3");
    await expect
      .poll(async () => readDefinitionList(summary.locator("dl")))
      .toEqual({
        Items: "3",
        Subtotal: "৳180",
        Discounts: "-৳24",
        Delivery: "৳60",
        Total: "৳216",
      });
    expect(await readDefinitionList(storeCard.locator("dl"))).toEqual({
      "Items subtotal": "৳180",
      Discounts: "-৳24",
      Delivery: "৳60",
      "Store total": "৳216",
    });

    // Decreasing quantity restores the previous totals.
    await storeCard.getByRole("button", { name: "Decrease quantity of Fresh Tomatoes" }).click();
    await expect(storeCard.locator('[aria-label="Quantity of Fresh Tomatoes"]')).toHaveText("2");
    await expect
      .poll(async () => (await readDefinitionList(summary.locator("dl"))).Total)
      .toBe("৳164");

    // Removing the last line item shows the empty state and resets the badge.
    await storeCard.getByRole("button", { name: "Remove Fresh Tomatoes from cart" }).click();
    await expect(
      page.getByRole("heading", {
        level: 2,
        name: "Your basket is waiting for its first item.",
      }),
    ).toBeVisible();
    await expect(page.getByText("Your cart is empty", { exact: true })).toBeVisible();
    await expect(page.locator('[data-testid="cart-count"]:visible')).toHaveText("0");
    await expect(page.getByRole("link", { name: "Start shopping" })).toHaveAttribute("href", "/shop");

    expect(errors).toEqual([]);
  });

  test("groups a multi-store cart by store with per-store delivery and clears after confirmation", async ({
    page,
  }) => {
    const errors = collectPageErrors(page);
    await registerCustomer(page, "e2e.cart.multi");

    await addProductFromDetail(page, "fresh-tomatoes", "Fresh Tomatoes", 2);
    await addProductFromDetail(page, "sweet-oranges", "Sweet Oranges", 1);
    await expect(page.locator('[data-testid="cart-count"]:visible')).toHaveText("3");

    await page.goto("/cart");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("My cart");

    const shonaliCard = page.locator('section[aria-label="Cart items from Shonali Bazar"]');
    const meghnaCard = page.locator('section[aria-label="Cart items from Meghna Daily Grocers"]');
    await expect(shonaliCard).toBeVisible();
    await expect(meghnaCard).toBeVisible();

    expect(await readDefinitionList(shonaliCard.locator("dl"))).toEqual({
      "Items subtotal": "৳120",
      Discounts: "-৳16",
      Delivery: "৳60",
      "Store total": "৳164",
    });
    expect(await readDefinitionList(meghnaCard.locator("dl"))).toEqual({
      "Items subtotal": "৳180",
      Delivery: "৳60",
      "Store total": "৳240",
    });
    await expect(meghnaCard.locator("del")).toHaveCount(0);
    await expect(meghnaCard.getByText("৳180", { exact: true }).first()).toBeVisible();
    await expect(
      shonaliCard.getByText("Add ৳1,380 more from Shonali Bazar for free delivery."),
    ).toBeVisible();
    await expect(
      meghnaCard.getByText("Add ৳1,320 more from Meghna Daily Grocers for free delivery."),
    ).toBeVisible();

    const summary = page.locator('aside[aria-label="Order summary"]');
    expect(await readDefinitionList(summary.locator("dl"))).toEqual({
      Items: "3",
      Subtotal: "৳300",
      Discounts: "-৳16",
      Delivery: "৳120",
      Total: "৳404",
    });

    await expectNoHorizontalOverflow(page);
    await expectNoSeriousAxeViolations(page, "multi-store cart");

    // Clearing asks for confirmation and "Keep items" leaves the cart untouched.
    await summary.getByRole("button", { name: "Clear cart" }).click();
    await expect(summary.getByText("Remove all items from your cart?")).toBeVisible();
    await summary.getByRole("button", { name: "Keep items" }).click();
    await expect(summary.getByText("Remove all items from your cart?")).toHaveCount(0);
    await expect(page.locator('[data-testid="cart-count"]:visible')).toHaveText("3");
    await expect(summary.getByRole("link", { name: "Proceed to checkout" })).toBeVisible();

    await summary.getByRole("button", { name: "Clear cart" }).click();
    await summary.getByRole("button", { name: "Yes, clear cart" }).click();
    await expect(
      page.getByRole("heading", {
        level: 2,
        name: "Your basket is waiting for its first item.",
      }),
    ).toBeVisible();
    await expect(page.locator('[data-testid="cart-count"]:visible')).toHaveText("0");
    await expect(page.getByText("Cart cleared.")).toBeVisible();

    expect(errors).toEqual([]);
  });
});
