import { describe, expect, it } from "vitest";

import { isNavItemActive, mainNav } from "@/lib/navigation";
import {
  buildLoginHref,
  getDashboardPath,
  getProductPath,
  getSafeRedirectPath,
  getStorePath,
  ROUTES,
} from "@/lib/routes";

describe("getDashboardPath", () => {
  it("maps each role to its own dashboard", () => {
    expect(getDashboardPath("customer")).toBe("/dashboard");
    expect(getDashboardPath("manager")).toBe("/manager");
    expect(getDashboardPath("admin")).toBe("/admin");
  });
});

describe("catalogue path helpers", () => {
  it("builds product and store paths from slugs", () => {
    expect(getProductPath("fresh-tomatoes")).toBe("/products/fresh-tomatoes");
    expect(getStorePath("shonali-bazar")).toBe("/stores/shonali-bazar");
  });

  it("encodes unexpected slug characters safely", () => {
    expect(getProductPath("a/b c")).toBe("/products/a%2Fb%20c");
    expect(getStorePath("store?x=1")).toBe("/stores/store%3Fx%3D1");
  });
});

describe("getSafeRedirectPath", () => {
  it("keeps same-origin relative paths", () => {
    expect(getSafeRedirectPath("/shop")).toBe("/shop");
    expect(getSafeRedirectPath("/orders/abc?tab=items")).toBe("/orders/abc?tab=items");
    expect(getSafeRedirectPath("  /dashboard  ")).toBe("/dashboard");
    expect(getSafeRedirectPath("/login-help")).toBe("/login-help");
  });

  it("rejects empty, absolute and protocol-relative targets", () => {
    expect(getSafeRedirectPath(null)).toBeNull();
    expect(getSafeRedirectPath(undefined)).toBeNull();
    expect(getSafeRedirectPath("")).toBeNull();
    expect(getSafeRedirectPath("https://evil.example")).toBeNull();
    expect(getSafeRedirectPath("//evil.example")).toBeNull();
    expect(getSafeRedirectPath("javascript:alert(1)")).toBeNull();
    expect(getSafeRedirectPath("shop")).toBeNull();
  });

  it("rejects backslashes, control characters and loops into auth pages", () => {
    expect(getSafeRedirectPath("/\\evil.example")).toBeNull();
    expect(getSafeRedirectPath("/shop\\evil")).toBeNull();
    expect(getSafeRedirectPath("/shop\nSet-Cookie: x=1")).toBeNull();
    expect(getSafeRedirectPath("/login")).toBeNull();
    expect(getSafeRedirectPath("/login?next=/shop")).toBeNull();
    expect(getSafeRedirectPath("/register")).toBeNull();
    expect(getSafeRedirectPath("/register?role=manager")).toBeNull();
  });
});

describe("buildLoginHref", () => {
  it("encodes safe intended routes and drops unsafe ones", () => {
    expect(buildLoginHref()).toBe(ROUTES.login);
    expect(buildLoginHref("/shop?q=rice")).toBe("/login?next=%2Fshop%3Fq%3Drice");
    expect(buildLoginHref("//evil.example")).toBe("/login");
    expect(buildLoginHref("/login")).toBe("/login");
  });
});

describe("mainNav and isNavItemActive", () => {
  it("lists the public navigation entries", () => {
    expect(mainNav.map((item) => item.href)).toEqual(["/", "/shop"]);
  });

  it("matches the home route exactly and section routes by prefix", () => {
    expect(isNavItemActive("/", "/")).toBe(true);
    expect(isNavItemActive("/shop", "/")).toBe(false);
    expect(isNavItemActive("/shop", "/shop")).toBe(true);
    expect(isNavItemActive("/shop/fresh", "/shop")).toBe(true);
    expect(isNavItemActive("/shopkeeper", "/shop")).toBe(false);
    expect(isNavItemActive("/cart", "/shop")).toBe(false);
  });
});
