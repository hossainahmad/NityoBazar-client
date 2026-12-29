import { expect, test } from "@playwright/test";

import {
  collectPageErrors,
  E2E_BASE_URL,
  expectNoHorizontalOverflow,
  expectNoSeriousAxeViolations,
  productSlugsIn,
  registerCustomer,
  settlePage,
} from "./helpers";

const main = (page: import("@playwright/test").Page) => page.locator("#main-content");

test.describe("Product details", () => {
  test("guests are redirected to login with the intended route preserved", async ({ page }) => {
    await page.goto("/products/fresh-tomatoes?ref=e2e");

    await expect(page).toHaveURL(/\/login\?next=/);
    expect(new URL(page.url()).searchParams.get("next")).toBe("/products/fresh-tomatoes?ref=e2e");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Log in to NityoBazar");
  });

  test("a stale access cookie is rejected by the server session check and redirected to login", async ({
    page,
  }) => {
    await page.context().addCookies([
      {
        name: "nb_access_token",
        value: "stale.invalid.token",
        url: E2E_BASE_URL,
        httpOnly: true,
        sameSite: "Lax",
      },
    ]);

    await page.goto("/products/fresh-tomatoes");

    await expect(page).toHaveURL(/\/login\?next=/);
    expect(new URL(page.url()).searchParams.get("next")).toBe("/products/fresh-tomatoes");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Log in to NityoBazar");
  });

  test("signed-in shoppers see full product details, gallery, store info and related products", async ({
    page,
  }) => {
    const errors = collectPageErrors(page);
    await registerCustomer(page);

    await page.goto("/products/fresh-tomatoes");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Fresh Tomatoes");
    await expect(page).toHaveTitle("Fresh Tomatoes | NityoBazar");

    // Product details stay out of search indexes and canonicalise to the clean URL.
    await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute(
      "content",
      /noindex/,
    );
    await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute(
      "content",
      /follow/,
    );
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      /\/products\/fresh-tomatoes$/,
    );

    // Breadcrumbs trace home -> shop -> category -> product.
    const breadcrumb = page.getByRole("navigation", { name: "Breadcrumb" });
    await expect(breadcrumb.getByRole("link", { name: "Home" })).toHaveAttribute("href", "/");
    await expect(breadcrumb.getByRole("link", { name: "Shop" })).toHaveAttribute("href", "/shop");
    await expect(breadcrumb.getByRole("link", { name: "Fresh Vegetables" })).toHaveAttribute(
      "href",
      "/shop?category=fresh-vegetables",
    );
    await expect(breadcrumb.locator('[aria-current="page"]')).toHaveText("Fresh Tomatoes");

    // Category chip, seller link, price, discount and stock.
    await expect(
      page.getByRole("link", { name: "Fresh Vegetables", exact: true }).first(),
    ).toHaveAttribute("href", "/shop?category=fresh-vegetables");
    await expect(main(page).getByText("Sold by").first()).toBeVisible();
    await expect(
      page.locator("main").getByRole("link", { name: "Shonali Bazar", exact: true }),
    ).toHaveAttribute("href", "/stores/shonali-bazar");
    await expect(main(page).getByText("৳52", { exact: true })).toBeVisible();
    const regularPrice = page.locator("del").filter({ hasText: "৳60" });
    await expect(regularPrice).toHaveCount(1);
    await expect(regularPrice).toContainText("Regular price");
    await expect(main(page).getByText("Save 13%", { exact: true })).toBeVisible();
    await expect(main(page).getByText("Sold as 1 kg", { exact: true })).toBeVisible();
    await expect(main(page).getByText("In stock", { exact: true }).first()).toBeVisible();
    await expect(main(page).getByText(/^\d+ in stock$/).first()).toBeVisible();

    // Gallery: two photos, second thumb changes the main image.
    const mainImage = page.locator('img[alt="Fresh Tomatoes"]');
    await expect(mainImage).toHaveAttribute("src", /1567306226416-28f0efdc88ce/);
    const imageOne = page.getByRole("button", { name: "Show image 1 of 2" });
    const imageTwo = page.getByRole("button", { name: "Show image 2 of 2" });
    await expect(imageOne).toHaveAttribute("aria-pressed", "true");
    await expect(imageTwo).toHaveAttribute("aria-pressed", "false");
    await imageTwo.click();
    await expect(imageTwo).toHaveAttribute("aria-pressed", "true");
    await expect(imageOne).toHaveAttribute("aria-pressed", "false");
    await expect(mainImage).toHaveAttribute("src", /1566385101042-1a0aa0c1268c/);

    // Purchase panel: working quantity stepper and live customer cart CTA.
    const quantity = main(page).locator("#purchase-quantity");
    const decrease = page.getByRole("button", { name: "Decrease quantity" });
    const increase = page.getByRole("button", { name: "Increase quantity" });
    await expect(quantity).toHaveValue("1");
    await expect(decrease).toBeDisabled();
    await expect(increase).toBeEnabled();
    await increase.click();
    await increase.click();
    await expect(quantity).toHaveValue("3");
    await decrease.click();
    await expect(quantity).toHaveValue("2");
    const addToCart = page.getByRole("button", { name: "Add to cart", exact: true });
    await expect(addToCart).toBeEnabled();
    await expect(addToCart).toHaveAttribute("aria-describedby", "purchase-note");
    await expect(page.locator("#purchase-note")).toContainText(
      "Items are saved to your cart. Final totals are confirmed at checkout.",
    );
    await expect(main(page).getByText("Sold as: 1 kg · Fresh Tomatoes")).toBeVisible();

    // Seller card, contact details and product facts.
    const storeSection = page.locator('section[aria-labelledby="product-store-heading"]');
    await expect(storeSection.getByRole("heading", { level: 2 })).toHaveText("Shonali Bazar");
    await expect(storeSection).toContainText(
      "A family-run neighbourhood bazar in Dhanmondi known for fresh produce, everyday staples and friendly service.",
    );
    await expect(storeSection).toContainText("House 27, Road 8, Dhanmondi, Dhaka 1209");
    await expect(
      storeSection.getByRole("link", { name: "+880 1711-000101", exact: true }),
    ).toHaveAttribute("href", "tel:+8801711000101");
    await expect(storeSection).toContainText("Daily · 8:00 AM – 10:00 PM");
    await expect(storeSection.getByRole("link", { name: "Visit store" })).toHaveAttribute(
      "href",
      "/stores/shonali-bazar",
    );
    expect(await storeSection.locator("dl dt").allTextContents()).toEqual([
      "Category",
      "Unit",
      "Store",
      "Availability",
    ]);
    const storeFacts = await storeSection.locator("dl dd").allTextContents();
    expect(storeFacts.slice(0, 3)).toEqual(["Fresh Vegetables", "1 kg", "Shonali Bazar"]);
    // Exact stock depends on earlier checkout specs in the shared E2E database.
    expect(storeFacts[3]).toMatch(/^\d+ in stock$/);

    // Related products: same category, current product excluded.
    const related = page.locator('section[aria-labelledby="related-heading"]');
    await expect(related.getByRole("heading", { level: 2 })).toHaveText("You might also like");
    expect(await productSlugsIn(related)).toEqual([
      "sweet-carrots",
      "crisp-cucumbers",
      "red-potatoes",
      "green-capsicum",
    ]);
    await expect(related.getByRole("link", { name: /More in Fresh Vegetables/i })).toHaveAttribute(
      "href",
      "/shop?category=fresh-vegetables",
    );

    await settlePage(page);
    await expectNoHorizontalOverflow(page);
    await expectNoSeriousAxeViolations(page, "product detail");
    expect(errors).toEqual([]);
  });

  test("out-of-stock products disable purchasing and explain why", async ({ page }) => {
    const errors = collectPageErrors(page);
    await registerCustomer(page, "e2e.oos");

    await page.goto("/products/green-capsicum");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Green Capsicum");
    await expect(page).toHaveTitle("Green Capsicum | NityoBazar");

    await expect(main(page).getByText("৳55", { exact: true })).toBeVisible();
    await expect(page.locator("del").filter({ hasText: "৳55" })).toHaveCount(0);
    await expect(main(page).getByText(/^Save \d+%$/)).toHaveCount(0);

    await expect(main(page).getByText("Out of stock", { exact: true }).first()).toBeVisible();
    await expect(main(page).getByText("This item is currently unavailable.")).toBeVisible();
    await expect(main(page).getByText("Sold as 500 g", { exact: true })).toBeVisible();

    const quantity = main(page).locator("#purchase-quantity");
    await expect(quantity).toHaveValue("1");
    await expect(page.getByRole("button", { name: "Decrease quantity" })).toBeDisabled();
    await expect(page.getByRole("button", { name: "Increase quantity" })).toBeDisabled();
    const addToCart = page.getByRole("button", { name: "Out of stock", exact: true });
    await expect(addToCart).toBeDisabled();
    await expect(addToCart).toHaveAttribute("aria-describedby", "purchase-note");
    await expect(page.locator("#purchase-note")).toContainText(
      "This item is out of stock right now. Check back soon.",
    );
    await expect(main(page).getByText("Sold as: 500 g", { exact: true })).toBeVisible();

    const storeSection = page.locator('section[aria-labelledby="product-store-heading"]');
    await expect(storeSection.locator("dl dd").nth(3)).toHaveText("Out of stock");
    const related = page.locator('section[aria-labelledby="related-heading"]');
    await expect(related.locator("[data-product-card]")).toHaveCount(4);

    await settlePage(page);
    await expectNoHorizontalOverflow(page);
    await expectNoSeriousAxeViolations(page, "out-of-stock product");
    expect(errors).toEqual([]);
  });

  test("unknown product slugs render an accessible product-not-found page", async ({ page }) => {
    const errors = collectPageErrors(page);
    await registerCustomer(page, "e2e.missing");

    const response = await page.goto("/products/does-not-exist");
    // Streamed not-found content may finish after headers (200) or respond 404;
    // either way the page must carry noindex and the product-not-found state.
    expect([200, 404]).toContain(response?.status());

    await expect(
      page.getByRole("heading", { level: 1, name: "This product is no longer on the shelf." }),
    ).toBeVisible();
    await expect(main(page).getByText("Product not found", { exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: "Browse the shop" })).toHaveAttribute("href", "/shop");
    await expect(page.getByRole("link", { name: "Back to home" })).toHaveAttribute("href", "/");
    await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute("content", /noindex/);

    await settlePage(page);
    await expectNoHorizontalOverflow(page);
    await expectNoSeriousAxeViolations(page, "product not found");
    expect(errors).toEqual([]);
  });
});
