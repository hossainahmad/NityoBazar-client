import { expect, test } from "@playwright/test";

import {
  collectPageErrors,
  expectNoHorizontalOverflow,
  productSlugsIn,
  waitForHomeCatalogue,
} from "./helpers";

// In-stock, discounted, imaged products with stock >= 15 all share the top
// featured score; ties resolve newest-first, which is the tail of the seed.
const FEATURED_SLUGS = [
  "herbal-bath-soap",
  "laundry-detergent-powder",
  "dishwashing-liquid",
  "chicken-drumsticks",
  "broiler-chicken",
  "premium-tea-leaves",
  "sandwich-bread",
  "salted-butter",
];

const OFFER_SLUGS = [
  "himsagar-mangoes",
  "ripe-bananas",
  "red-chilli-powder",
  "sweet-carrots",
];

const POPULAR_STORE_SLUGS = [
  "meghna-daily-grocers",
  "padma-fresh-market",
  "shonali-bazar",
  "jamuna-organic-hub",
  "karnaphuli-family-store",
];

test.describe("Homepage catalogue", () => {
  test("renders live featured products, offers, categories and popular stores", async ({
    page,
  }) => {
    const errors = collectPageErrors(page);
    await page.goto("/");
    await waitForHomeCatalogue(page);

    // --- Featured products --------------------------------------------------
    const featured = page.locator('section[aria-labelledby="featured-heading"]');
    expect(await productSlugsIn(featured)).toEqual(FEATURED_SLUGS);

    const firstFeatured = featured.locator('[data-product-card="herbal-bath-soap"]');
    await expect(firstFeatured).toContainText("Herbal Bath Soap");
    await expect(firstFeatured).toContainText("Home & Personal Care");
    await expect(firstFeatured).toContainText("Karnaphuli Family Store");
    await expect(firstFeatured).toContainText("৳165");
    await expect(firstFeatured).toContainText("৳190");
    await expect(firstFeatured).toContainText("-13%");
    await expect(firstFeatured).toContainText("3 × 100 g");
    await expect(firstFeatured).toContainText("In stock");
    await expect(
      featured.getByRole("link", { name: /View all products/i }),
    ).toHaveAttribute("href", "/shop");

    // --- Special offers -----------------------------------------------------
    const offers = page.locator('section[aria-labelledby="special-offers-heading"]');
    expect(await productSlugsIn(offers)).toEqual(OFFER_SLUGS);
    const offerBadges = await offers
      .locator("[data-product-card]")
      .evaluateAll((cards) =>
        cards.map(
          (card) =>
            Array.from(card.querySelectorAll("span"))
              .map((span) => span.textContent?.trim() ?? "")
              .find((text) => /^-\d+%$/.test(text)) ?? "",
        ),
      );
    expect(offerBadges).toEqual(["-18%", "-17%", "-14%", "-14%"]);
    await expect(offers.getByRole("link", { name: /See all offers/i })).toHaveAttribute(
      "href",
      "/shop?discounted=1",
    );

    // --- Categories ---------------------------------------------------------
    const categories = page.locator('section[aria-labelledby="categories-heading"]');
    const categoryItems = categories.locator('ul[role="list"] > li');
    await expect(categoryItems).toHaveCount(8);
    for (const item of await categoryItems.all()) {
      await expect(item).toContainText("5 products");
    }
    const produceTile = categories.getByRole("link", { name: /Fresh Vegetables/i });
    await expect(produceTile).toHaveAttribute("href", "/shop?category=fresh-vegetables");

    // --- Popular stores -----------------------------------------------------
    const stores = page.locator('section[aria-labelledby="stores-heading"]');
    const storeSlugs = await stores
      .locator("[data-store-card]")
      .evaluateAll((cards) => cards.map((card) => card.getAttribute("data-store-card") ?? ""));
    expect(storeSlugs).toEqual(POPULAR_STORE_SLUGS);

    const storeStats: Record<string, [string, string]> = {
      "meghna-daily-grocers": ["9", "8"],
      "padma-fresh-market": ["9", "8"],
      "shonali-bazar": ["9", "8"],
      "jamuna-organic-hub": ["8", "7"],
      "karnaphuli-family-store": ["5", "5"],
    };
    for (const [slug, [products, inStock]] of Object.entries(storeStats)) {
      const card = stores.locator(`[data-store-card="${slug}"]`);
      await expect(card.locator("dl dd").nth(0)).toHaveText(products);
      await expect(card.locator("dl dd").nth(1)).toHaveText(inStock);
    }

    // --- Footer offer shortcut ----------------------------------------------
    const footer = page.getByRole("contentinfo");
    await footer.scrollIntoViewIfNeeded();
    await expect(footer.getByRole("link", { name: "Special offers" })).toHaveAttribute(
      "href",
      "/shop?discounted=1",
    );

    await expectNoHorizontalOverflow(page);
    expect(errors).toEqual([]);
  });

  test("links from the homepage reach filtered shop, store profile and auth-gated product", async ({
    page,
  }) => {
    // Category tile -> filtered shop listing.
    await page.goto("/");
    await waitForHomeCatalogue(page);
    await page
      .locator('section[aria-labelledby="categories-heading"]')
      .getByRole("link", { name: /Fresh Vegetables/i })
      .click();
    await expect(page).toHaveURL(/\/shop\?category=fresh-vegetables$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Shop groceries");
    await expect(page.getByText("Showing 1–5 of 5 products")).toBeVisible();
    await expect(page.locator("main [data-product-card]:visible")).toHaveCount(5);

    // Store card -> public store profile.
    await page.goto("/");
    await waitForHomeCatalogue(page);
    await page
      .locator('section[aria-labelledby="stores-heading"]')
      .getByRole("link", { name: "Shonali Bazar", exact: true })
      .click();
    await expect(page).toHaveURL(/\/stores\/shonali-bazar$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Shonali Bazar");
    await expect(page.getByText("Showing 1–9 of 9 products")).toBeVisible();

    // Product card -> auth-gated detail page redirects guests to login.
    await page.goto("/");
    await waitForHomeCatalogue(page);
    await page
      .locator('section[aria-labelledby="featured-heading"]')
      .getByRole("link", { name: "Herbal Bath Soap", exact: true })
      .click();
    await expect(page).toHaveURL(/\/login\?next=/);
    expect(new URL(page.url()).searchParams.get("next")).toBe("/products/herbal-bath-soap");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Welcome back is almost ready.",
    );
  });

  test("hero slider exposes slide controls, wraps around and navigates to filtered offers", async ({
    page,
  }) => {
    await page.goto("/");
    await waitForHomeCatalogue(page);

    const hero = page.locator('section[aria-label="Promotions"]');
    await expect(hero).toHaveAttribute("aria-roledescription", "carousel");
    await expect(hero.locator('[aria-roledescription="slide"]')).toHaveCount(3);

    const slide = (label: string) => hero.locator(`[aria-label="${label}"]`);
    const slide1 = slide("Slide 1 of 3: Your everyday bazar");
    const slide2 = slide("Slide 2 of 3: Fresh from your neighbourhood");
    const slide3 = slide("Slide 3 of 3: Special offers");

    const dot = (label: string) => hero.getByRole("button", { name: label });
    const dot1 = dot("Show slide 1: Your everyday bazar");
    const dot2 = dot("Show slide 2: Fresh from your neighbourhood");

    // Slide 1 is active initially; the others are aria-hidden and inert.
    await expect(slide1).not.toHaveAttribute("aria-hidden", "true");
    await expect(slide2).toHaveAttribute("aria-hidden", "true");
    await expect(slide2).toHaveAttribute("inert", "");
    await expect(slide3).toHaveAttribute("aria-hidden", "true");
    await expect(dot1).toHaveAttribute("aria-current", "true");
    await expect(dot2).not.toHaveAttribute("aria-current", "true");

    // Next moves to slide 2, which links to fresh produce and today's offers.
    await hero.getByRole("button", { name: "Next slide" }).click();
    await expect(slide2).not.toHaveAttribute("aria-hidden", "true");
    await expect(slide1).toHaveAttribute("aria-hidden", "true");
    await expect(dot2).toHaveAttribute("aria-current", "true");
    await expect(
      slide2.getByRole("heading", { name: /Fresh from your neighbourhood/i }),
    ).toBeVisible();
    await expect(slide2.getByRole("link", { name: "Shop fresh produce" })).toHaveAttribute(
      "href",
      "/shop?category=fresh-vegetables",
    );
    await expect(slide2.getByRole("link", { name: /See today's offers/i })).toHaveAttribute(
      "href",
      "/shop?discounted=1",
    );

    // Next moves to slide 3, which links to special offers and fresh fruit.
    await hero.getByRole("button", { name: "Next slide" }).click();
    await expect(slide3).not.toHaveAttribute("aria-hidden", "true");
    await expect(dot("Show slide 3: Special offers")).toHaveAttribute("aria-current", "true");
    await expect(
      slide3.getByRole("heading", { name: /Bigger baskets, smaller bills/i }),
    ).toBeVisible();
    await expect(slide3.getByRole("link", { name: /See special offers/i })).toHaveAttribute(
      "href",
      "/shop?discounted=1",
    );
    await expect(slide3.getByRole("link", { name: "Shop fresh fruit" })).toHaveAttribute(
      "href",
      "/shop?category=fresh-fruits",
    );

    // Next wraps back to slide 1; Previous wraps back to slide 3.
    await hero.getByRole("button", { name: "Next slide" }).click();
    await expect(dot1).toHaveAttribute("aria-current", "true");
    await hero.getByRole("button", { name: "Previous slide" }).click();
    await expect(slide3).not.toHaveAttribute("aria-hidden", "true");

    // Dots jump directly to a slide.
    await dot2.click();
    await expect(dot2).toHaveAttribute("aria-current", "true");
    await expect(slide2).not.toHaveAttribute("aria-hidden", "true");

    // Pause toggle flips label and pressed state.
    const pause = hero.getByRole("button", { name: "Pause promotions slideshow" });
    await expect(pause).toHaveAttribute("aria-pressed", "false");
    await pause.click();
    const play = hero.getByRole("button", { name: "Play promotions slideshow" });
    await expect(play).toHaveAttribute("aria-pressed", "true");
    await play.click();
    await expect(
      hero.getByRole("button", { name: "Pause promotions slideshow" }),
    ).toHaveAttribute("aria-pressed", "false");

    // Slide 3 CTA opens the discounted catalogue.
    await hero.getByRole("button", { name: "Show slide 3: Special offers" }).click();
    await slide3.getByRole("link", { name: /See special offers/i }).click();
    await expect(page).toHaveURL(/\/shop\?discounted=1$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Shop groceries");
    await expect(page.getByText("Showing 1–12 of 24 products")).toBeVisible();
  });

  test("reduced motion hides the autoplay toggle while manual controls keep working", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await waitForHomeCatalogue(page);

    const hero = page.locator('section[aria-label="Promotions"]');
    await expect(
      hero.getByRole("button", { name: /promotions slideshow/i }),
    ).toHaveCount(0);

    await hero.getByRole("button", { name: "Next slide" }).click();
    await expect(
      hero.locator('[aria-label="Slide 2 of 3: Fresh from your neighbourhood"]'),
    ).not.toHaveAttribute("aria-hidden", "true");
    await expect(
      hero.getByRole("button", { name: "Show slide 2: Fresh from your neighbourhood" }),
    ).toHaveAttribute("aria-current", "true");
  });

  test("autoplay advances the hero after seven seconds and can be paused", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "Autoplay timing is covered once on the desktop project to keep the suite fast");

    await page.goto("/");
    await waitForHomeCatalogue(page);

    const hero = page.locator('section[aria-label="Promotions"]');
    const dot1 = hero.getByRole("button", { name: "Show slide 1: Your everyday bazar" });
    const dot2 = hero.getByRole("button", {
      name: "Show slide 2: Fresh from your neighbourhood",
    });
    await expect(dot1).toHaveAttribute("aria-current", "true");

    // Pause after the first advance so the test ends deterministically (the
    // click also confirms the manual pause control is wired).
    await expect(dot2).toHaveAttribute("aria-current", "true", { timeout: 14_000 });
    await hero.getByRole("button", { name: "Pause promotions slideshow" }).click();
    await expect(
      hero.getByRole("button", { name: "Play promotions slideshow" }),
    ).toHaveAttribute("aria-pressed", "true");
  });
});
