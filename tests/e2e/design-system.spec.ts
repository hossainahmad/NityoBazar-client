import { expect, test } from "@playwright/test";

import {
  collectPageErrors,
  expectNoHorizontalOverflow,
  expectNoSeriousAxeViolations,
  saveScreenshot,
  settlePage,
} from "./helpers";

test.describe("Internal design-system guide", () => {
  test("renders every token and component section and is excluded from indexing", async ({
    page,
  }) => {
    const errors = collectPageErrors(page);
    const response = await page.goto("/design-system");
    expect(response?.status()).toBe(200);

    await expect(page).toHaveTitle("Design system | NityoBazar");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex, nofollow");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("The NityoBazar design language.");
    await expect(page.getByText("Internal style guide")).toBeVisible();

    for (const id of [
      "brand",
      "colour",
      "typography",
      "layout",
      "buttons",
      "badges",
      "forms",
      "cards",
      "feedback",
      "motion",
    ]) {
      await expect(page.locator(`section#${id}`)).toBeAttached();
      await expect(page.locator(`#${id}-heading`)).toBeVisible();
    }

    // Colour tokens: 23 swatches plus the approved-pairings table.
    await expect(page.locator("#colour ul li")).toHaveCount(23);
    await expect(page.locator("#colour table tbody tr")).toHaveCount(12);
    await expect(page.locator("#colour").getByText("forest", { exact: true }).first()).toBeVisible();
    await expect(page.locator("#colour").getByText("#174b32").first()).toBeVisible();

    // Brand variants are all shown from the generated assets: full, light and two marks.
    const brandImages = page.locator("#brand img");
    await expect(brandImages).toHaveCount(4);

    // Typography specimens and component examples render.
    await expect(page.locator("#typography").getByText("Plus Jakarta Sans", { exact: true })).toBeVisible();
    for (const variant of ["primary", "secondary", "accent", "outline", "ghost"]) {
      await expect(page.locator("#buttons").getByRole("button", { name: variant, exact: true })).toBeVisible();
    }
    await expect(page.locator("#buttons").getByRole("button", { name: "Saving changes" })).toBeDisabled();
    await expect(page.locator("#badges").locator("[data-slot='badge']")).toHaveCount(15);
    await expect(page.locator("#forms").getByLabel("Full name")).toBeVisible();
    await expect(page.locator("#forms").getByLabel("Delivery address")).toBeVisible();
    await expect(page.locator("#forms").getByLabel("Email address")).toHaveAttribute("aria-invalid", "true");
    await expect(page.locator("#forms").getByLabel("Store category")).toBeDisabled();
    await expect(page.locator("#feedback").getByRole("heading", { name: "No orders yet" })).toBeVisible();

    await expectNoHorizontalOverflow(page);
    expect(errors).toEqual([]);
  });

  test("passes automated accessibility checks", async ({ page }) => {
    await page.goto("/design-system");
    await settlePage(page);
    await expectNoSeriousAxeViolations(page, "design-system");
  });

  test("captures a full-page visual QA screenshot", async ({ page }, testInfo) => {
    await page.goto("/design-system");
    await settlePage(page);
    await saveScreenshot(page, testInfo, "design-system");
  });
});
