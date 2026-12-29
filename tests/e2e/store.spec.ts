import { expect, test } from "@playwright/test";

import {
  collectPageErrors,
  expectNoHorizontalOverflow,
  expectNoSeriousAxeViolations,
  productSlugsIn,
  settlePage,
} from "./helpers";

const main = (page: import("@playwright/test").Page) => page.locator("#main-content");

test.describe("Store profile", () => {
  test("shows public store details, live stats and its product listing", async ({ page }) => {
    const errors = collectPageErrors(page);
    await page.goto("/stores/shonali-bazar");

    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Shonali Bazar");
    await expect(page).toHaveTitle("Shonali Bazar | NityoBazar");
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      /\/stores\/shonali-bazar$/,
    );

    const breadcrumb = page.getByRole("navigation", { name: "Breadcrumb" });
    await expect(breadcrumb.getByRole("link", { name: "Home" })).toHaveAttribute("href", "/");
    await expect(breadcrumb.getByRole("link", { name: "Shop" })).toHaveAttribute("href", "/shop");
    await expect(breadcrumb.locator('[aria-current="page"]')).toHaveText("Shonali Bazar");

    await expect(main(page).getByText("Neighbourhood store", { exact: true })).toBeVisible();
    await expect(main(page).getByText("A family-run neighbourhood bazar")).toBeVisible();
    await expect(main(page).getByText("House 27, Road 8, Dhanmondi, Dhaka 1209")).toBeVisible();
    await expect(
      page.getByRole("link", { name: "+880 1711-000101", exact: true }),
    ).toHaveAttribute("href", "tel:+8801711000101");
    await expect(main(page).getByText("Daily · 8:00 AM – 10:00 PM")).toBeVisible();

    expect(await page.locator("main dl dt").allTextContents()).toEqual([
      "Products",
      "In stock",
      "Categories",
    ]);
    expect(await page.locator("main dl dd").allTextContents()).toEqual(["9", "8", "8"]);

    await expect(main(page).getByText("Shop this store", { exact: true })).toBeVisible();
    await expect(
      page.getByRole("heading", { level: 2, name: "Products from Shonali Bazar" }),
    ).toBeVisible();
    await expect(main(page).getByText("9 products · 8 in stock")).toBeVisible();
    await expect(main(page).getByText("Showing 1–9 of 9 products")).toBeVisible();

    const listing = main(page).locator('section[aria-labelledby="store-products-heading"]');
    const slugs = await productSlugsIn(listing);
    expect(slugs).toHaveLength(9);
    expect(slugs).toEqual(expect.arrayContaining(["fresh-tomatoes", "green-capsicum"]));
    await expect(page.getByRole("navigation", { name: "Pagination" })).toHaveCount(0);

    // Out-of-stock card: disabled CTA, no add-to-cart link.
    const capsicumCard = listing.locator('[data-product-card="green-capsicum"]');
    await expect(capsicumCard).toContainText("Green Capsicum");
    await expect(capsicumCard.getByText("Out of stock", { exact: true }).first()).toBeVisible();
    await expect(capsicumCard.getByRole("button", { name: "Out of stock" })).toBeDisabled();
    await expect(capsicumCard.getByRole("link", { name: /Add to cart/ })).toHaveCount(0);

    // In-stock card links to the auth-gated product detail page.
    const tomatoesCard = listing.locator('[data-product-card="fresh-tomatoes"]');
    await expect(tomatoesCard).toContainText("Fresh Tomatoes");
    await expect(tomatoesCard).toContainText("৳52");
    await expect(tomatoesCard).toContainText("-13%");
    await expect(
      tomatoesCard.getByRole("link", { name: "Add to cart: Fresh Tomatoes" }),
    ).toHaveAttribute("href", "/login?next=%2Fproducts%2Ffresh-tomatoes");

    await settlePage(page);
    await expectNoHorizontalOverflow(page);
    await expectNoSeriousAxeViolations(page, "store profile");
    expect(errors).toEqual([]);
  });

  test("ignores invalid pages and offers a way back when a page is empty", async ({ page }) => {
    await page.goto("/stores/shonali-bazar?page=abc");
    await expect(main(page).getByText("Showing 1–9 of 9 products")).toBeVisible();
    await expect(main(page).locator('section[aria-labelledby="store-products-heading"] [data-product-card]')).toHaveCount(9);

    await page.goto("/stores/shonali-bazar?page=2");
    await expect(
      page.getByRole("heading", { name: "You've reached the end of the aisle." }),
    ).toBeVisible();
    const back = page.getByRole("link", { name: "Back to page 1" });
    await expect(back).toHaveAttribute("href", "/stores/shonali-bazar");
    await back.click();
    await expect(page).toHaveURL(/\/stores\/shonali-bazar$/);
    await expect(main(page).getByText("Showing 1–9 of 9 products")).toBeVisible();
  });

  test("unknown store slugs render an accessible store-not-found page", async ({ page }) => {
    const errors = collectPageErrors(page);
    const response = await page.goto("/stores/does-not-exist");
    // Streamed not-found content may finish after headers (200) or respond 404;
    // either way it must carry noindex and the store-not-found state.
    expect([200, 404]).toContain(response?.status());

    await expect(
      page.getByRole("heading", { level: 1, name: "We couldn't find that store." }),
    ).toBeVisible();
    await expect(main(page).getByText("Store not found", { exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: "Browse the shop" })).toHaveAttribute("href", "/shop");
    await expect(page.getByRole("link", { name: "Back to home" })).toHaveAttribute("href", "/");
    await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute("content", /noindex/);

    await settlePage(page);
    await expectNoHorizontalOverflow(page);
    await expectNoSeriousAxeViolations(page, "store not found");
    expect(errors).toEqual([]);
  });

  test("product links from a store profile send guests to login with the intended route", async ({
    page,
  }) => {
    await page.goto("/stores/shonali-bazar");
    await expect(main(page).getByText("Showing 1–9 of 9 products")).toBeVisible();

    await main(page)
      .locator('section[aria-labelledby="store-products-heading"] [data-product-card="fresh-tomatoes"]')
      .getByRole("link", { name: "Fresh Tomatoes", exact: true })
      .click();

    await expect(page).toHaveURL(/\/login\?next=/);
    expect(new URL(page.url()).searchParams.get("next")).toBe("/products/fresh-tomatoes");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Log in to NityoBazar");
  });
});
