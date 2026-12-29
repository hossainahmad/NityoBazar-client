import { expect, test } from "@playwright/test";

import {
  collectPageErrors,
  expectNoHorizontalOverflow,
  expectNoSeriousAxeViolations,
} from "./helpers";

test.describe("Navigation", () => {
  test("desktop primary navigation moves between home and shop", async ({ page, isMobile }) => {
    test.skip(isMobile, "Desktop header navigation is hidden on mobile viewports");

    const errors = collectPageErrors(page);
    await page.goto("/");

    const header = page.getByRole("banner");
    const primaryNav = header.getByRole("navigation", { name: "Primary" });
    await primaryNav.getByRole("link", { name: "Shop" }).click();

    await expect(page).toHaveURL(/\/shop$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Shop groceries");
    await expect(page.getByText("Showing 1–12 of 40 products")).toBeVisible();
    await expect(primaryNav.getByRole("link", { name: "Shop" })).toHaveAttribute("aria-current", "page");
    await expect(primaryNav.getByRole("link", { name: "Home" })).not.toHaveAttribute("aria-current");

    // Brand logo returns home and clears the active state.
    await header.getByRole("link", { name: "NityoBazar home" }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(primaryNav.getByRole("link", { name: "Home" })).toHaveAttribute("aria-current", "page");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Your everyday bazar");

    await expectNoHorizontalOverflow(page);
    expect(errors).toEqual([]);
  });

  test("desktop header exposes guest auth actions", async ({ page, isMobile }) => {
    test.skip(isMobile, "Desktop header actions are hidden on mobile viewports");

    await page.goto("/");
    const header = page.getByRole("banner");
    await header.getByRole("link", { name: "Log in" }).click();
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Log in to NityoBazar");
    await page.getByRole("link", { name: "Create an account" }).click();
    await expect(page).toHaveURL(/\/register$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Create your account");
  });

  test("mobile drawer opens, traps focus, closes with Escape and navigates", async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "The navigation drawer is only shown on mobile viewports");

    const errors = collectPageErrors(page);
    await page.goto("/");

    await expect(page.getByRole("button", { name: "Open navigation menu" })).toBeVisible();
    // Radix marks the background aria-hidden while the modal is open, so the
    // trigger is addressed structurally once the drawer has been opened.
    const trigger = page.locator('header button[aria-haspopup="dialog"]');
    await trigger.click();

    const dialog = page.getByRole("dialog", { name: "NityoBazar navigation menu" });
    await expect(dialog).toBeVisible();
    await expect(trigger).toHaveAttribute("aria-expanded", "true");

    const mobileNav = dialog.getByRole("navigation", { name: "Mobile primary" });
    await expect(mobileNav.getByRole("link", { name: "Home" })).toHaveAttribute("aria-current", "page");
    await expect(mobileNav.getByRole("link", { name: "Shop" })).toHaveAttribute("href", "/shop");
    await expect(dialog.getByRole("link", { name: "Create account" })).toHaveAttribute("href", "/register");
    await expect(dialog.getByRole("link", { name: "Log in" })).toHaveAttribute("href", "/login");
    await expect(dialog.getByText(/Free delivery on store orders over ৳1,500\./)).toBeVisible();
    await expectNoSeriousAxeViolations(page, "mobile drawer open", { include: '[role="dialog"]' });

    // Focus moves into the modal (close button first) and stays inside it while tabbing.
    await expect(dialog.getByRole("button", { name: "Close menu" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(dialog.getByRole("link", { name: "Home" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(dialog.getByRole("link", { name: "Shop" })).toBeFocused();

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(trigger).toHaveAttribute("aria-expanded", "false");

    // Re-open and navigate to the shop; the drawer closes on navigation.
    await trigger.click();
    await expect(dialog).toBeVisible();
    await mobileNav.getByRole("link", { name: "Shop" }).click();
    await expect(page).toHaveURL(/\/shop$/);
    await expect(dialog).toBeHidden();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Shop groceries");
    await expect(page.getByText("Showing 1–12 of 40 products")).toBeVisible();
    await expectNoHorizontalOverflow(page);
    expect(errors).toEqual([]);
  });

  test("skip link is the first tab stop and jumps to main content", async ({ page }) => {
    await page.goto("/");
    await page.keyboard.press("Tab");

    const skipLink = page.getByRole("link", { name: "Skip to main content" });
    await expect(skipLink).toBeFocused();
    await expect(skipLink).toBeVisible();
    await skipLink.press("Enter");
    await expect(page).toHaveURL(/#main-content$/);
  });
});

test.describe("Authentication entry points and protected routes", () => {
  const authPages = [
    {
      path: "/login",
      heading: "Log in to NityoBazar",
      eyebrow: "Welcome back",
      primary: { label: "Create an account", target: "/register" },
    },
    {
      path: "/register",
      heading: "Create your account",
      eyebrow: "Join NityoBazar",
      primary: { label: "Log in", target: "/login" },
    },
  ] as const;

  for (const authPage of authPages) {
    test(`${authPage.path} renders the real auth screen in the focused shell and links only to real routes`, async ({
      page,
    }) => {
      const errors = collectPageErrors(page);
      const response = await page.goto(authPage.path);
      expect(response?.status()).toBe(200);

      await expect(page.getByRole("heading", { level: 1 })).toHaveText(authPage.heading);
      await expect(page.getByText(authPage.eyebrow, { exact: true })).toBeVisible();

      const primary = page.getByRole("link", { name: authPage.primary.label, exact: true });
      await expect(primary).toHaveAttribute("href", authPage.primary.target);
      await expect(primary).toBeVisible();

      // Auth pages use the focused shell: no storefront nav, just a way back home.
      await expect(page.getByRole("navigation", { name: "Primary" })).toHaveCount(0);
      await expect(page.getByRole("button", { name: "Open navigation menu" })).toHaveCount(0);
      await expect(page.getByRole("link", { name: "Back to home" }).first()).toBeVisible();

      // No dead links: every anchor has a real target (internal, mailto/tel, social or the skip link).
      const hrefs = await page
        .locator("a")
        .evaluateAll((anchors) => anchors.map((anchor) => anchor.getAttribute("href")));
      expect(hrefs.length).toBeGreaterThan(0);
      for (const href of hrefs) {
        expect(href).toBeTruthy();
        expect(
          href === "#main-content" ||
            href!.startsWith("/") ||
            /^(https:\/\/|mailto:|tel:)/.test(href!),
          `Unexpected link target: ${href}`,
        ).toBe(true);
      }

      // Interactive controls must have an accessible name.
      const unnamedButtons = await page
        .locator("button")
        .evaluateAll((buttons) =>
          buttons.filter((button) => !button.textContent?.trim() && !button.getAttribute("aria-label")).length,
        );
      expect(unnamedButtons).toBe(0);

      await expectNoHorizontalOverflow(page);
      await expectNoSeriousAxeViolations(page, authPage.path);
      expect(errors).toEqual([]);

      // The primary action is a real navigation, not a dead end.
      await primary.click();
      await expect(page).toHaveURL(new RegExp(`${authPage.primary.target.replace(/\/$/, "") || "/"}$`));
    });
  }

  test("guests opening protected routes are sent to login with the intended route preserved", async ({
    page,
  }) => {
    for (const path of ["/cart", "/checkout", "/dashboard", "/dashboard/orders", "/dashboard/profile"]) {
      await page.goto(path);
      await expect(page).toHaveURL(/\/login\?next=/);
      expect(new URL(page.url()).searchParams.get("next")).toBe(path);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText("Log in to NityoBazar");
    }
  });

  test("auth pages can switch between login and register and return home", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("link", { name: "Create an account" }).click();
    await expect(page).toHaveURL(/\/register$/);

    await page.getByRole("link", { name: "Log in", exact: true }).click();
    await expect(page).toHaveURL(/\/login$/);

    await page.getByRole("link", { name: "Back to home" }).first().click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Your everyday bazar");
  });

  test("unknown routes render the branded 404 page", async ({ page }) => {
    const response = await page.goto("/this-aisle-does-not-exist");
    expect(response?.status()).toBe(404);

    await expect(page).toHaveTitle("Page not found | NityoBazar");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("This aisle doesn't exist.");
    await expect(page.getByRole("main").getByText("Error 404")).toBeVisible();
    await expect(page.getByRole("banner")).toBeVisible();
    await expect(page.getByRole("contentinfo")).toBeVisible();

    const home = page.getByRole("link", { name: "Back to home" });
    const shop = page.getByRole("link", { name: "Visit the shop" });
    await expect(home).toHaveAttribute("href", "/");
    await expect(shop).toHaveAttribute("href", "/shop");

    await expectNoHorizontalOverflow(page);
    await expectNoSeriousAxeViolations(page, "404");

    await shop.click();
    await expect(page).toHaveURL(/\/shop$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Shop groceries");
    await expect(
      page.locator("#main-content").getByText("Showing 1–12 of 40 products"),
    ).toBeVisible();
  });
});
