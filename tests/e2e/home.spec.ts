import { expect, test } from "@playwright/test";

import {
  collectPageErrors,
  expectNoHorizontalOverflow,
  expectNoSeriousAxeViolations,
  hasHiddenMotionAncestor,
  saveScreenshot,
  settlePage,
  waitForHomeCatalogue,
} from "./helpers";

test.describe("Home page", () => {
  test("renders the brand homepage with working navigation and no runtime errors", async ({
    page,
    isMobile,
  }) => {
    const errors = collectPageErrors(page);

    await page.goto("/");
    await waitForHomeCatalogue(page);
    await expect(page).toHaveTitle("NityoBazar — Your Everyday Bazar.");

    const heading = page.getByRole("heading", { level: 1 });
    await expect(heading).toBeVisible();
    await expect(heading).toContainText("Your everyday bazar");
    await expect(heading).toContainText("made effortless.");

    await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /NityoBazar connects you/i);
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", /\/brand\/og-default\.png$/);
    await expect(page.locator('link[rel="icon"]')).toHaveCount(1);

    // Responsive header: desktop shows inline nav, mobile shows the drawer trigger.
    const primaryNav = page.getByRole("navigation", { name: "Primary" });
    const menuButton = page.getByRole("button", { name: "Open navigation menu" });
    if (isMobile) {
      await expect(primaryNav).toBeHidden();
      await expect(menuButton).toBeVisible();
    } else {
      await expect(primaryNav).toBeVisible();
      await expect(menuButton).toBeHidden();
      await expect(primaryNav.getByRole("link", { name: "Home" })).toHaveAttribute("aria-current", "page");
      await expect(primaryNav.getByRole("link", { name: "Shop" })).toBeVisible();
    }

    await expect(page.getByRole("link", { name: "Shopping cart, 0 items" })).toBeVisible();
    await expect(page.getByTestId("cart-count")).toHaveText("0");

    // In-page anchor navigates to the "Why NityoBazar" section.
    await page.getByRole("link", { name: "Why NityoBazar" }).click();
    await expect(page).toHaveURL(/#why-nityobazar$/);
    await expect(page.locator("#why-nityobazar-heading")).toBeInViewport();
    await expect(page.getByRole("heading", { name: "A better way to fill your basket." })).toBeVisible();

    // Footer is real and reachable.
    const footer = page.getByRole("contentinfo");
    await footer.scrollIntoViewIfNeeded();
    await expect(footer.getByRole("link", { name: "Shop" })).toHaveAttribute("href", "/shop");
    await expect(footer.getByText("© NityoBazar. All rights reserved.")).toBeVisible();

    await expectNoHorizontalOverflow(page);
    expect(errors).toEqual([]);
  });

  test("passes automated accessibility checks", async ({ page }) => {
    const errors = collectPageErrors(page);
    await page.goto("/");
    await waitForHomeCatalogue(page);
    await settlePage(page);
    await expectNoSeriousAxeViolations(page, "home");
    expect(errors).toEqual([]);
  });

  test("captures a full-page visual QA screenshot without horizontal overflow", async ({
    page,
  }, testInfo) => {
    await page.goto("/");
    await waitForHomeCatalogue(page);
    await expectNoHorizontalOverflow(page);
    await settlePage(page);
    await saveScreenshot(page, testInfo, "home");
  });

  test("reveals sections on scroll and disables entrance motion for reduced-motion users", async ({
    page,
  }) => {
    await page.goto("/");
    await waitForHomeCatalogue(page);

    // Default motion: the benefit cards start hidden until scrolled into view.
    expect(await hasHiddenMotionAncestor(page, "#why-nityobazar-heading")).toBe(true);
    await page.locator("#why-nityobazar-heading").scrollIntoViewIfNeeded();
    await expect
      .poll(async () => hasHiddenMotionAncestor(page, "#why-nityobazar-heading"), { timeout: 5000 })
      .toBe(false);

    // Reduced motion: after hydration the content is statically visible, even below the fold.
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await waitForHomeCatalogue(page);
    await expect
      .poll(async () => hasHiddenMotionAncestor(page, "#why-nityobazar-heading"), { timeout: 5000 })
      .toBe(false);
    await expect
      .poll(async () => hasHiddenMotionAncestor(page, "#how-it-works-heading"), { timeout: 5000 })
      .toBe(false);
  });

  test("applies the brand tokens and self-hosted Plus Jakarta Sans font", async ({ page }) => {
    await page.goto("/");

    const styles = await page.evaluate(() => {
      const body = getComputedStyle(document.body);
      const heading = getComputedStyle(document.querySelector("h1")!);
      const primaryCta = getComputedStyle(
        document.querySelector('main a[href="/shop"]')!,
      );
      return {
        bodyBackground: body.backgroundColor,
        bodyColor: body.color,
        bodyFont: body.fontFamily,
        headingWeight: heading.fontWeight,
        headingColor: heading.color,
        ctaBackground: primaryCta.backgroundColor,
        ctaColor: primaryCta.color,
        fontLoaded: document.fonts.check('600 16px "Plus Jakarta Sans"'),
      };
    });

    expect(styles.bodyBackground).toBe("rgb(247, 248, 244)");
    expect(styles.bodyColor).toBe("rgb(18, 36, 27)");
    expect(styles.bodyFont).toContain("Plus Jakarta Sans");
    expect(styles.headingWeight).toBe("800");
    expect(styles.headingColor).toBe("rgb(11, 107, 69)");
    expect(styles.ctaBackground).toBe("rgb(11, 107, 69)");
    expect(styles.ctaColor).toBe("rgb(247, 248, 244)");
    expect(styles.fontLoaded).toBe(true);
  });
});
