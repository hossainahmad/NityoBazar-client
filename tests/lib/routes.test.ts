import { describe, expect, it } from "vitest";

import { isNavItemActive, mainNav } from "@/lib/navigation";
import {
  buildLoginHref,
  buildRegisterHref,
  getDashboardPath,
  getManagerOrderPath,
  getProfilePath,
  getManagerProductEditPath,
  getOrderPath,
  getPaymentResultPath,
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

describe("getProfilePath", () => {
  it("maps each role to its own profile route", () => {
    expect(getProfilePath("customer")).toBe("/dashboard/profile");
    expect(getProfilePath("manager")).toBe("/manager/profile");
    expect(getProfilePath("admin")).toBe("/admin/profile");
  });
});

describe("Phase 7 admin route constants", () => {
  it("exposes every administrator workspace route", () => {
    expect(ROUTES).toMatchObject({
      admin: "/admin",
      adminManagers: "/admin/managers",
      adminStores: "/admin/stores",
      adminCategories: "/admin/categories",
      adminTransactions: "/admin/transactions",
      adminProfile: "/admin/profile",
    });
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

describe("Phase 5 route helpers", () => {
  it("builds encoded order and payment result paths", () => {
    expect(getOrderPath("order-1")).toBe("/dashboard/orders/order-1");
    expect(getOrderPath("order/a b")).toBe("/dashboard/orders/order%2Fa%20b");
    expect(getPaymentResultPath("success")).toBe("/checkout/payment/success");
    expect(getPaymentResultPath("fail", "PAY 1/2")).toBe(
      "/checkout/payment/fail?payment=PAY%201%2F2",
    );
    expect(getPaymentResultPath("cancel", null)).toBe("/checkout/payment/cancel");
  });

  it("exposes the Phase 5 route constants", () => {
    expect(ROUTES).toMatchObject({
      cart: "/cart",
      checkout: "/checkout",
      login: "/login",
      register: "/register",
      forgotPassword: "/forgot-password",
      resetPassword: "/reset-password",
      dashboard: "/dashboard",
      orders: "/dashboard/orders",
      profile: "/dashboard/profile",
    });
  });
});

describe("Phase 6 route helpers", () => {
  it("builds encoded manager product edit and order paths", () => {
    expect(getManagerProductEditPath("product-1")).toBe(
      "/manager/products/product-1/edit",
    );
    expect(getManagerProductEditPath("product/a b")).toBe(
      "/manager/products/product%2Fa%20b/edit",
    );
    expect(getManagerOrderPath("order-1")).toBe("/manager/orders/order-1");
    expect(getManagerOrderPath("order/a b")).toBe("/manager/orders/order%2Fa%20b");
  });

  it("exposes the admin route constant", () => {
    expect(ROUTES).toMatchObject({ admin: "/admin" });
  });

  it("exposes the Phase 6 manager route constants", () => {
    expect(ROUTES).toMatchObject({
      manager: "/manager",
      managerStore: "/manager/store",
      managerProductNew: "/manager/products/new",
      managerOrders: "/manager/orders",
      managerProfile: "/manager/profile",
    });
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

describe("buildRegisterHref", () => {
  it("preserves safe intended routes and drops unsafe ones", () => {
    expect(buildRegisterHref()).toBe(ROUTES.register);
    expect(buildRegisterHref("/products/fresh-tomatoes")).toBe(
      "/register?next=%2Fproducts%2Ffresh-tomatoes",
    );
    expect(buildRegisterHref("https://evil.example")).toBe("/register");
    expect(buildRegisterHref("/register?role=manager")).toBe("/register");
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
