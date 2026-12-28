import { describe, expect, it } from "vitest";

import {
  buildShopHref,
  getPaginationItems,
  hasActiveFilters,
  MAX_PRICE_TAKA,
  MAX_SEARCH_LENGTH,
  parsePageNumber,
  parseShopParams,
  parseTakaInput,
  PRODUCT_SORTS,
  PRODUCT_SORT_OPTIONS,
  shopHrefWith,
  SHOP_PAGE_SIZE,
  type ShopParams,
} from "@/lib/shop-params";

const defaults: ShopParams = {
  inStock: false,
  discounted: false,
  sort: "relevance",
  page: 1,
};

describe("shop constants", () => {
  it("exposes every supported sort once with a matching label", () => {
    expect(PRODUCT_SORTS).toEqual([
      "relevance",
      "featured",
      "newest",
      "price_asc",
      "price_desc",
      "discount",
      "name_asc",
    ]);
    expect(PRODUCT_SORT_OPTIONS.map((option) => option.value)).toEqual([...PRODUCT_SORTS]);
    expect(PRODUCT_SORT_OPTIONS.every((option) => option.label.length > 0)).toBe(true);
  });

  it("uses a 12-product page and mirrors the API price ceiling in taka", () => {
    expect(SHOP_PAGE_SIZE).toBe(12);
    expect(MAX_PRICE_TAKA).toBe(1_000_000);
    expect(MAX_SEARCH_LENGTH).toBe(100);
  });
});

describe("parseTakaInput", () => {
  it("parses whole-taka amounts and strips currency symbols, commas and spaces", () => {
    expect(parseTakaInput("0")).toBe(0);
    expect(parseTakaInput("52")).toBe(52);
    expect(parseTakaInput("৳1,250")).toBe(1250);
    expect(parseTakaInput(" 1000000 ")).toBe(1_000_000);
  });

  it("rejects blanks, negatives, decimals and out-of-range values", () => {
    expect(parseTakaInput(null)).toBeUndefined();
    expect(parseTakaInput(undefined)).toBeUndefined();
    expect(parseTakaInput("")).toBeUndefined();
    expect(parseTakaInput("   ")).toBeUndefined();
    expect(parseTakaInput("-5")).toBeUndefined();
    expect(parseTakaInput("10.5")).toBeUndefined();
    expect(parseTakaInput("1e3")).toBeUndefined();
    expect(parseTakaInput("abc")).toBeUndefined();
    expect(parseTakaInput("1000001")).toBeUndefined();
    expect(parseTakaInput("99999999999999999999")).toBeUndefined();
  });
});

describe("parsePageNumber", () => {
  it("accepts positive whole numbers and normalises blanks to page 1", () => {
    expect(parsePageNumber("1")).toBe(1);
    expect(parsePageNumber(" 12 ")).toBe(12);
    expect(parsePageNumber(null)).toBe(1);
    expect(parsePageNumber(undefined)).toBe(1);
  });

  it("falls back to page 1 for zero, negatives, decimals, text and unsafe integers", () => {
    expect(parsePageNumber("0")).toBe(1);
    expect(parsePageNumber("-3")).toBe(1);
    expect(parsePageNumber("1.5")).toBe(1);
    expect(parsePageNumber("abc")).toBe(1);
    expect(parsePageNumber("99999999999999999999")).toBe(1);
  });
});

describe("parseShopParams", () => {
  it("returns canonical defaults for an empty query", () => {
    expect(parseShopParams()).toEqual(defaults);
    expect(parseShopParams({})).toEqual(defaults);
  });

  it("normalises every valid filter, sort and page", () => {
    const params = parseShopParams({
      q: "  Rice  ",
      category: "Fresh-Vegetables",
      store: "shonali-bazar",
      minPrice: "100",
      maxPrice: "500",
      inStock: "1",
      discounted: "1",
      sort: "price_asc",
      page: "3",
    });

    expect(params).toEqual({
      q: "Rice",
      category: "fresh-vegetables",
      store: "shonali-bazar",
      minPrice: 100,
      maxPrice: 500,
      inStock: true,
      discounted: true,
      sort: "price_asc",
      page: 3,
    });
  });

  it("accepts URLSearchParams and repeated keys (first value wins)", () => {
    const search = new URLSearchParams("q=mango&category=fresh-fruits&page=2&page=9");
    expect(parseShopParams(search)).toEqual({
      q: "mango",
      category: "fresh-fruits",
      inStock: false,
      discounted: false,
      sort: "relevance",
      page: 2,
    });

    expect(parseShopParams({ q: ["first", "second"], page: ["4", "5"] })).toMatchObject({
      q: "first",
      page: 4,
    });
  });

  it("ignores invalid searches, slugs, flags, sorts and pages", () => {
    const params = parseShopParams({
      q: "x".repeat(MAX_SEARCH_LENGTH + 1),
      category: "Fresh Vegetables",
      store: "-bad-",
      minPrice: "-5",
      maxPrice: "abc",
      inStock: "true",
      discounted: "yes",
      sort: "cheapest",
      page: "0",
    });

    expect(params).toEqual(defaults);
  });

  it("keeps a search at the maximum length", () => {
    const q = "a".repeat(MAX_SEARCH_LENGTH);
    expect(parseShopParams({ q }).q).toBe(q);
  });

  it("drops both price bounds when the minimum exceeds the maximum", () => {
    const params = parseShopParams({ minPrice: "500", maxPrice: "100" });
    expect(params.minPrice).toBeUndefined();
    expect(params.maxPrice).toBeUndefined();
    expect(params).toEqual(defaults);
  });

  it("keeps an equal price range and single-sided bounds", () => {
    expect(parseShopParams({ minPrice: "200", maxPrice: "200" })).toMatchObject({
      minPrice: 200,
      maxPrice: 200,
    });
    expect(parseShopParams({ maxPrice: "300" })).toMatchObject({ maxPrice: 300 });
    expect(parseShopParams({ minPrice: "0" })).toMatchObject({ minPrice: 0 });
  });

  it("treats only inStock=1 and discounted=1 as active flags", () => {
    expect(parseShopParams({ inStock: "0", discounted: "0" })).toMatchObject({
      inStock: false,
      discounted: false,
    });
    expect(parseShopParams({ inStock: "1" })).toMatchObject({ inStock: true, discounted: false });
    expect(parseShopParams({ discounted: "1" })).toMatchObject({ inStock: false, discounted: true });
  });
});

describe("buildShopHref", () => {
  it("returns the bare shop URL for defaults", () => {
    expect(buildShopHref()).toBe("/shop");
    expect(buildShopHref(defaults)).toBe("/shop");
  });

  it("serialises filters in a stable canonical order", () => {
    expect(
      buildShopHref({
        q: "rice",
        category: "rice-grains",
        store: "meghna-grocery",
        minPrice: 10,
        maxPrice: 100,
        inStock: true,
        discounted: true,
        sort: "price_asc",
        page: 2,
      }),
    ).toBe(
      "/shop?q=rice&category=rice-grains&store=meghna-grocery&minPrice=10&maxPrice=100&inStock=1&discounted=1&sort=price_asc&page=2",
    );
  });

  it("trims text, lowercases slugs, keeps zero prices and omits non-positive pages", () => {
    expect(
      buildShopHref({
        q: "  mango  ",
        category: " Fresh-Fruits ",
        store: "Shonali-Bazar",
        minPrice: 0,
        page: 1,
      }),
    ).toBe("/shop?q=mango&category=fresh-fruits&store=shonali-bazar&minPrice=0");
    expect(buildShopHref({ page: 0 })).toBe("/shop");
    expect(buildShopHref({ sort: "relevance" })).toBe("/shop");
  });

  it("encodes reserved characters in the search term", () => {
    expect(buildShopHref({ q: "rice & dal" })).toBe("/shop?q=rice+%26+dal");
  });
});

describe("shopHrefWith", () => {
  const base: ShopParams = {
    q: "rice",
    category: "rice-grains",
    inStock: true,
    discounted: false,
    sort: "price_asc",
    page: 3,
  };

  it("resets to page 1 when any filter changes", () => {
    expect(shopHrefWith(base, { store: "meghna-grocery" })).toBe(
      "/shop?q=rice&category=rice-grains&store=meghna-grocery&inStock=1&sort=price_asc",
    );
  });

  it("preserves the current page when the patch targets the page", () => {
    expect(shopHrefWith(base, { page: 2 })).toBe(
      "/shop?q=rice&category=rice-grains&inStock=1&sort=price_asc&page=2",
    );
  });

  it("removes filters set to undefined", () => {
    expect(shopHrefWith(base, { q: undefined, inStock: false })).toBe(
      "/shop?category=rice-grains&sort=price_asc",
    );
  });
});

describe("hasActiveFilters", () => {
  it("is false for defaults and for sort/page-only views", () => {
    expect(hasActiveFilters(defaults)).toBe(false);
    expect(hasActiveFilters({ ...defaults, sort: "price_desc", page: 4 })).toBe(false);
  });

  it.each<Partial<ShopParams>>([
    { q: "rice" },
    { category: "rice-grains" },
    { store: "meghna-grocery" },
    { minPrice: 0 },
    { maxPrice: 100 },
    { inStock: true },
    { discounted: true },
  ])("is true when a narrowing filter is present: %o", (patch) => {
    expect(hasActiveFilters({ ...defaults, ...patch })).toBe(true);
  });
});

describe("getPaginationItems", () => {
  it("returns no items for empty ranges and every page for short lists", () => {
    expect(getPaginationItems(1, 0)).toEqual([]);
    expect(getPaginationItems(1, -2)).toEqual([]);
    expect(getPaginationItems(1, 1)).toEqual([1]);
    expect(getPaginationItems(3, 5)).toEqual([1, 2, 3, 4, 5]);
    expect(getPaginationItems(1, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it("keeps the first and last pages with one neighbour around the current page", () => {
    expect(getPaginationItems(1, 10)).toEqual([1, 2, 3, 4, 5, "ellipsis", 10]);
    expect(getPaginationItems(4, 10)).toEqual([1, 2, 3, 4, 5, "ellipsis", 10]);
    expect(getPaginationItems(5, 10)).toEqual([1, "ellipsis", 4, 5, 6, "ellipsis", 10]);
    expect(getPaginationItems(7, 10)).toEqual([1, "ellipsis", 6, 7, 8, 9, 10]);
    expect(getPaginationItems(10, 10)).toEqual([1, "ellipsis", 6, 7, 8, 9, 10]);
  });

  it("clamps out-of-range and non-finite current pages", () => {
    expect(getPaginationItems(0, 10)).toEqual([1, 2, 3, 4, 5, "ellipsis", 10]);
    expect(getPaginationItems(99, 10)).toEqual([1, "ellipsis", 6, 7, 8, 9, 10]);
    expect(getPaginationItems(Number.NaN, 3)).toEqual([1, 2, 3]);
  });
});
