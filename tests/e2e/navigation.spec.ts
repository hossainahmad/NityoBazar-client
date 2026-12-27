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
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("The shelves are being stocked.");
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
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Welcome back is almost ready.");
    await page.getByRole("link", { name: "Create an account" }).click();
    await expect(page).toHaveURL(/\/register$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Your NityoBazar account starts here.");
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

    // Re-open and navigate to the shop placeholder; the drawer closes on navigation.
    await trigger.click();
    await expect(dialog).toBeVisible();
    await mobileNav.getByRole("link", { name: "Shop" }).click();
    await expect(page).toHaveURL(/\/shop$/);
    await expect(dialog).toBeHidden();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("The shelves are being stocked.");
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

test.describe("Placeholder routes and honest states", () => {
  const placeholders = [
    {
      path: "/shop",
      heading: "The shelves are being stocked.",
      eyebrow: "Opening soon",
      primary: { label: "Back to home", target: "/" },
      authLayout: false,
    },
    {
      path: "/cart",
      heading: "Your basket is waiting for its first item.",
      eyebrow: "Opening soon",
      primary: { label: "Back to home", target: "/" },
      authLayout: false,
    },
    {
      path: "/login",
      heading: "Welcome back is almost ready.",
      eyebrow: "Accounts opening soon",
      primary: { label: "Create an account", target: "/register" },
      authLayout: true,
    },
    {
      path: "/register",
      heading: "Your NityoBazar account starts here.",
      eyebrow: "Accounts opening soon",
      primary: { label: "Go to login", target: "/login" },
      authLayout: true,
    },
  ] as const;

  for (const placeholder of placeholders) {
    test(`${placeholder.path} clearly explains that the feature is opening soon and only links to real routes`, async ({
      page,
      isMobile,
    }) => {
      const errors = collectPageErrors(page);
      const response = await page.goto(placeholder.path);
      expect(response?.status()).toBe(200);

      await expect(page.getByRole("heading", { level: 1 })).toHaveText(placeholder.heading);
      await expect(page.getByText(placeholder.eyebrow, { exact: true })).toBeVisible();

      const primary = page.getByRole("link", { name: placeholder.primary.label });
      await expect(primary).toHaveAttribute("href", placeholder.primary.target);
      await expect(primary).toBeVisible();

      if (placeholder.authLayout) {
        // Auth pages use the focused shell: no storefront nav, just a way back home.
        await expect(page.getByRole("navigation", { name: "Primary" })).toHaveCount(0);
        await expect(page.getByRole("button", { name: "Open navigation menu" })).toHaveCount(0);
        await expect(page.getByRole("link", { name: "Back to home" }).first()).toBeVisible();
      } else {
        // Public pages use the storefront shell: inline nav on desktop, drawer trigger on mobile.
        if (isMobile) {
          await expect(page.getByRole("navigation", { name: "Primary" })).toHaveCount(0);
          await expect(page.getByRole("button", { name: "Open navigation menu" })).toBeVisible();
        } else {
          await expect(page.getByRole("navigation", { name: "Primary" })).toBeVisible();
        }
        await expect(page.getByRole("contentinfo")).toBeAttached();
      }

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
      await expectNoSeriousAxeViolations(page, placeholder.path);
      expect(errors).toEqual([]);

      // The primary action is a real navigation, not a dead end.
      await primary.click();
      await expect(page).toHaveURL(new RegExp(`${placeholder.primary.target.replace(/\/$/, "") || "/"}$`));
    });
  }

  test("auth pages can switch between login and register and return home", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("link", { name: "Create an account" }).click();
    await expect(page).toHaveURL(/\/register$/);

    await page.getByRole("link", { name: "Go to login" }).click();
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
    await expect(page.getByText("Error 404")).toBeVisible();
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
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("The shelves are being stocked.");
  });
});
