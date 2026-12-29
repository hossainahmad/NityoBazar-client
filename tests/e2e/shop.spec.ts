import { expect, test, type Page } from "@playwright/test";

import {
  collectPageErrors,
  expectNoHorizontalOverflow,
  expectNoSeriousAxeViolations,
  productSlugsIn,
  settlePage,
} from "./helpers";

const main = (page: Page) => page.locator("#main-content");
const cards = (page: Page) => page.locator("main [data-product-card]:visible");
const filters = (page: Page) => page.getByRole("complementary", { name: "Product filters" });
const priceForm = (page: Page) => page.locator('form[aria-label="Price range"]');

test.describe("Shop catalogue", () => {
  test("lists the full catalogue with working pagination", async ({ page }) => {
    const errors = collectPageErrors(page);
    await page.goto("/shop");

    await expect(page).toHaveTitle("Shop | NityoBazar");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Shop groceries");
    await expect(main(page).getByText("Showing 1–12 of 40 products")).toBeVisible();
    await expect(cards(page)).toHaveCount(12);
    await expect(main(page).getByText("Page 1 of 4")).toBeVisible();

    const pagination = page.getByRole("navigation", { name: "Pagination" });
    await expect(pagination.locator('[aria-current="page"]')).toHaveText(/Page 1$/);
    await expect(pagination.locator('[aria-label="Previous page"]')).toHaveAttribute(
      "aria-disabled",
      "true",
    );

    // Next page keeps the URL contract and updates the status line.
    await pagination.getByRole("link", { name: "Next page" }).click();
    await expect(page).toHaveURL(/\/shop\?page=2$/);
    await expect(main(page).getByText("Showing 13–24 of 40 products")).toBeVisible();
    await expect(main(page).getByText("Page 2 of 4")).toBeVisible();
    await expect(cards(page)).toHaveCount(12);
    await expect(
      page.getByRole("navigation", { name: "Pagination" }).locator('[aria-label="Previous page"]'),
    ).toHaveAttribute("href", "/shop");

    // Last page is reachable by URL and shows the remaining four products.
    await page.goto("/shop?page=4");
    await expect(main(page).getByText("Showing 37–40 of 40 products")).toBeVisible();
    await expect(main(page).getByText("Page 4 of 4")).toBeVisible();
    await expect(cards(page)).toHaveCount(4);
    const lastPagination = page.getByRole("navigation", { name: "Pagination" });
    await expect(lastPagination.locator('[aria-label="Next page"]')).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    await expect(lastPagination.locator('[aria-label="Previous page"]')).toHaveAttribute(
      "href",
      "/shop?page=3",
    );

    await expectNoHorizontalOverflow(page);
    expect(errors).toEqual([]);
  });

  test("restores filters from a shareable URL and removes chips", async ({ page }) => {
    await page.goto("/shop?category=fresh-vegetables&inStock=1&sort=price_asc");

    await expect(main(page).getByText("Showing 1–4 of 4 products")).toBeVisible();
    expect(await productSlugsIn(page.locator("main"))).toEqual([
      "sweet-carrots",
      "red-potatoes",
      "crisp-cucumbers",
      "fresh-tomatoes",
    ]);

    const rail = filters(page);
    await expect(main(page).locator("#shop-category")).toHaveValue("fresh-vegetables");
    await expect(main(page).locator("#shop-store")).toHaveValue("");
    await expect(main(page).locator("#shop-sort")).toHaveValue("price_asc");
    await expect(main(page).locator("#shop-in-stock")).toBeChecked();
    await expect(main(page).locator("#shop-discounted")).not.toBeChecked();

    await expect(
      rail.getByRole("link", { name: "Remove filter: Category: Fresh Vegetables" }),
    ).toBeVisible();
    await expect(rail.getByRole("link", { name: "Remove filter: In stock only" })).toBeVisible();

    // Removing one chip keeps the remaining filters and resets to page 1.
    await rail.getByRole("link", { name: "Remove filter: Category: Fresh Vegetables" }).click();
    await expect(page).toHaveURL(/\/shop\?inStock=1&sort=price_asc$/);
    await expect(main(page).getByText("Showing 1–12 of 36 products")).toBeVisible();
    await expect(main(page).locator("#shop-category")).toHaveValue("");
    await expect(main(page).locator("#shop-sort")).toHaveValue("price_asc");

    // Clear all returns to the canonical unfiltered shop URL.
    await filters(page).getByRole("link", { name: "Clear all", exact: true }).click();
    await expect(page).toHaveURL(/\/shop$/);
    await expect(main(page).getByText("Showing 1–12 of 40 products")).toBeVisible();
    await expect(filters(page).getByText("Active filters")).toHaveCount(0);
  });

  test("searches via the URL and the search form with empty states", async ({ page }) => {
    // URL search: "rice" matches names first and descriptions after.
    await page.goto("/shop?q=rice");
    await expect(main(page).getByText("Showing 1–4 of 4 products for “rice”")).toBeVisible();
    expect(await productSlugsIn(page.locator("main"))).toEqual([
      "chinigura-aromatic-rice",
      "miniket-rice",
      "deshi-ghee",
      "tok-doi",
    ]);
    await expect(main(page).locator("#shop-search")).toHaveValue("rice");
    await expect(
      filters(page).getByRole("link", { name: "Remove filter: Search: “rice”" }),
    ).toBeVisible();

    // Singular result copy.
    await page.goto("/shop?q=mango");
    await expect(main(page).getByText("Showing 1–1 of 1 product for “mango”")).toBeVisible();
    await expect(cards(page)).toHaveCount(1);
    await expect(cards(page).first()).toHaveAttribute("data-product-card", "himsagar-mangoes");

    // Empty search result points back to the full catalogue.
    await page.goto("/shop?q=unobtainium");
    await expect(
      page.getByRole("heading", { name: "No groceries match those filters." }),
    ).toBeVisible();
    await page.getByRole("link", { name: "Clear all filters" }).click();
    await expect(page).toHaveURL(/\/shop$/);
    await expect(main(page).getByText("Showing 1–12 of 40 products")).toBeVisible();

    // Submitting the search form updates the URL.
    await page.goto("/shop");
    await expect(main(page).getByText("Showing 1–12 of 40 products")).toBeVisible();
    const searchForm = page.getByRole("search", { name: "Search products" });
    await searchForm.locator("#shop-search").fill("rice");
    await searchForm.getByRole("button", { name: "Search", exact: true }).click();
    await expect(page).toHaveURL(/\/shop\?q=rice$/);
    await expect(main(page).getByText("Showing 1–4 of 4 products for “rice”")).toBeVisible();
  });

  test("applies category, store, availability and offer filters through controls", async ({
    page,
  }) => {
    await page.goto("/shop");
    await expect(main(page).getByText("Showing 1–12 of 40 products")).toBeVisible();

    await main(page).locator("#shop-category").selectOption("fresh-vegetables");
    await expect(page).toHaveURL(/\/shop\?category=fresh-vegetables$/);
    await expect(main(page).getByText("Showing 1–5 of 5 products")).toBeVisible();

    await main(page).locator("#shop-store").selectOption("shonali-bazar");
    await expect(page).toHaveURL(/\/shop\?category=fresh-vegetables&store=shonali-bazar$/);
    await expect(main(page).getByText("Showing 1–2 of 2 products")).toBeVisible();
    expect(await productSlugsIn(page.locator("main"))).toEqual([
      "fresh-tomatoes",
      "green-capsicum",
    ]);

    await main(page).locator("#shop-in-stock").check();
    await expect(page).toHaveURL(
      /\/shop\?category=fresh-vegetables&store=shonali-bazar&inStock=1$/,
    );
    await expect(main(page).getByText("Showing 1–1 of 1 product")).toBeVisible();
    expect(await productSlugsIn(page.locator("main"))).toEqual(["fresh-tomatoes"]);

    await main(page).locator("#shop-in-stock").uncheck();
    await expect(main(page).getByText("Showing 1–2 of 2 products")).toBeVisible();

    await filters(page)
      .getByRole("link", { name: "Remove filter: Category: Fresh Vegetables" })
      .click();
    await expect(page).toHaveURL(/\/shop\?store=shonali-bazar$/);
    await expect(main(page).getByText("Showing 1–9 of 9 products")).toBeVisible();

    // Offer quick-filter combines with in-stock.
    await page.goto("/shop");
    await expect(main(page).getByText("Showing 1–12 of 40 products")).toBeVisible();
    await main(page).locator("#shop-discounted").check();
    await expect(page).toHaveURL(/\/shop\?discounted=1$/);
    await expect(main(page).getByText("Showing 1–12 of 24 products")).toBeVisible();

    await main(page).locator("#shop-in-stock").check();
    await expect(page).toHaveURL(/\/shop\?inStock=1&discounted=1$/);
    await expect(main(page).getByText("Showing 1–12 of 22 products")).toBeVisible();
    await expect(filters(page).getByRole("link", { name: "Remove filter: On offer" })).toBeVisible();
    await expect(
      filters(page).getByRole("link", { name: "Remove filter: In stock only" }),
    ).toBeVisible();
  });

  test("sorts by price and biggest discount", async ({ page }) => {
    await page.goto("/shop?sort=price_asc");
    await expect(main(page).locator("#shop-sort")).toHaveValue("price_asc");
    await expect(main(page).getByText("Showing 1–12 of 40 products")).toBeVisible();
    const ascending = await productSlugsIn(page.locator("main"));
    expect(ascending.slice(0, 4)).toEqual([
      "sweet-carrots",
      "red-potatoes",
      "crisp-cucumbers",
      "fresh-tomatoes",
    ]);

    await main(page).locator("#shop-sort").selectOption("price_desc");
    await expect(page).toHaveURL(/\/shop\?sort=price_desc$/);
    await expect(main(page).getByText("Showing 1–12 of 40 products")).toBeVisible();
    const descending = await productSlugsIn(page.locator("main"));
    expect(descending.slice(0, 2)).toEqual(["deshi-ghee", "ground-coffee"]);

    await main(page).locator("#shop-sort").selectOption("discount");
    await expect(page).toHaveURL(/\/shop\?sort=discount$/);
    await expect(main(page).getByText("Showing 1–12 of 40 products")).toBeVisible();
    const discounted = await productSlugsIn(page.locator("main"));
    expect(discounted.slice(0, 4)).toEqual([
      "himsagar-mangoes",
      "ripe-bananas",
      "red-chilli-powder",
      "sweet-carrots",
    ]);
  });

  test("validates the price range inline before applying it", async ({ page }) => {
    await page.goto("/shop");
    await expect(main(page).getByText("Showing 1–12 of 40 products")).toBeVisible();

    const form = priceForm(page);
    await main(page).locator("#shop-min-price").fill("500");
    await main(page).locator("#shop-max-price").fill("100");
    await form.getByRole("button", { name: "Apply price range" }).click();
    await expect(main(page).locator("#shop-price-error")).toHaveText(
      "Minimum price can't be more than maximum price.",
    );
    await expect(page).toHaveURL(/\/shop$/);
    await expect(main(page).getByText("Showing 1–12 of 40 products")).toBeVisible();

    // Decimal input is rejected as not whole taka.
    await main(page).locator("#shop-min-price").fill("10.5");
    await main(page).locator("#shop-max-price").fill("100");
    await form.getByRole("button", { name: "Apply price range" }).click();
    await expect(main(page).locator("#shop-price-error")).toContainText(
      "Enter a minimum price in whole taka between ৳0 and",
    );
    await expect(page).toHaveURL(/\/shop$/);

    // Valid range filters the catalogue and creates removable chips.
    await main(page).locator("#shop-min-price").fill("50");
    await main(page).locator("#shop-max-price").fill("60");
    await form.getByRole("button", { name: "Apply price range" }).click();
    await expect(page).toHaveURL(/\/shop\?minPrice=50&maxPrice=60$/);
    await expect(main(page).getByText("Showing 1–5 of 5 products")).toBeVisible();
    const inRange = await productSlugsIn(page.locator("main"));
    expect([...inRange].sort()).toEqual(
      ["crisp-cucumbers", "fresh-tomatoes", "green-capsicum", "ripe-bananas", "sandwich-bread"].sort(),
    );
    await expect(main(page).locator("#shop-price-error")).toHaveCount(0);

    const rail = filters(page);
    await expect(rail.getByRole("link", { name: "Remove filter: Min: ৳50" })).toBeVisible();
    await expect(rail.getByRole("link", { name: "Remove filter: Max: ৳60" })).toBeVisible();

    // Removing the minimum keeps the maximum bound.
    await rail.getByRole("link", { name: "Remove filter: Min: ৳50" }).click();
    await expect(page).toHaveURL(/\/shop\?maxPrice=60$/);
    await expect(main(page).getByText("Showing 1–7 of 7 products")).toBeVisible();
    await expect(main(page).locator("#shop-min-price")).toHaveValue("");
    await expect(main(page).locator("#shop-max-price")).toHaveValue("60");
  });

  test("ignores malformed query values and handles out-of-range pages and unknown categories", async ({
    page,
  }) => {
    const errors = collectPageErrors(page);
    await page.goto(
      "/shop?sort=cheapest&page=abc&inStock=true&discounted=yes&minPrice=-5&maxPrice=abc&category=Not%20A%20Slug&store=%3Cscript%3E",
    );

    // Invalid values fall back to defaults instead of failing the page.
    await expect(main(page).getByText("Showing 1–12 of 40 products")).toBeVisible();
    await expect(cards(page)).toHaveCount(12);
    await expect(main(page).locator("#shop-sort")).toHaveValue("relevance");
    await expect(main(page).locator("#shop-in-stock")).not.toBeChecked();
    await expect(main(page).locator("#shop-discounted")).not.toBeChecked();
    await expect(main(page).locator("#shop-min-price")).toHaveValue("");
    await expect(main(page).locator("#shop-max-price")).toHaveValue("");
    await expect(main(page).locator("#shop-category")).toHaveValue("");
    await expect(main(page).locator("#shop-store")).toHaveValue("");
    await expect(filters(page).getByText("Active filters")).toHaveCount(0);

    // Page beyond the last page offers a link back to page 1.
    await page.goto("/shop?page=99");
    await expect(
      page.getByRole("heading", { name: "You've reached the end of the aisle." }),
    ).toBeVisible();
    const backToPageOne = page.getByRole("link", { name: "Back to page 1" });
    await expect(backToPageOne).toHaveAttribute("href", "/shop");
    await backToPageOne.click();
    await expect(page).toHaveURL(/\/shop$/);
    await expect(main(page).getByText("Showing 1–12 of 40 products")).toBeVisible();

    // Unknown but well-formed category slug shows a filter-aware empty state.
    await page.goto("/shop?category=does-not-exist");
    await expect(
      page.getByRole("heading", { name: "No groceries match those filters." }),
    ).toBeVisible();
    await expect(main(page).locator("#shop-category")).toHaveValue("does-not-exist");
    await expect(
      filters(page).getByRole("link", { name: "Remove filter: Category: does-not-exist" }),
    ).toBeVisible();
    await filters(page).getByRole("link", { name: "Clear all", exact: true }).click();
    await expect(page).toHaveURL(/\/shop$/);
    await expect(main(page).getByText("Showing 1–12 of 40 products")).toBeVisible();

    expect(errors).toEqual([]);
  });

  test("passes automated accessibility checks without horizontal overflow", async ({ page }) => {
    const errors = collectPageErrors(page);
    await page.goto("/shop?category=fresh-vegetables&sort=price_asc");
    await expect(main(page).getByText("Showing 1–5 of 5 products")).toBeVisible();
    await settlePage(page);
    await expectNoSeriousAxeViolations(page, "shop");
    await expectNoHorizontalOverflow(page);
    expect(errors).toEqual([]);
  });
});
