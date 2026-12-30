import fs from "node:fs";
import path from "node:path";

import AxeBuilder from "@axe-core/playwright";
import { expect, type ConsoleMessage, type Page, type TestInfo } from "@playwright/test";

type CollectPageErrorsOptions = {
  /**
   * Chromium logs every non-2xx `fetch` as a console resource error. Tests that
   * intentionally exercise a documented API failure can list it here so the
   * expected response does not fail the "no unexpected page errors" assertion.
   */
  ignoredFailedRequests?: Array<{ path: string | RegExp; status: number }>;
};

function isExpectedFailedRequest(
  message: ConsoleMessage,
  ignored: Array<{ path: string | RegExp; status: number }>,
): boolean {
  const location = message.location().url;
  if (!location) return false;

  let pathname = location;
  try {
    pathname = new URL(location).pathname;
  } catch {
    // Keep the raw location for non-URL console entries.
  }

  const text = message.text();
  return ignored.some(
    ({ path, status }) =>
      (typeof path === "string" ? pathname === path : path.test(pathname)) &&
      new RegExp(`\\b${status}\\b`).test(text),
  );
}

/** Records console errors and uncaught page errors emitted while a test runs. */
export function collectPageErrors(page: Page, options: CollectPageErrorsOptions = {}): string[] {
  const errors: string[] = [];
  const ignoredFailedRequests = [
    // The global AuthProvider probes `/api/auth/me` on first load; a 401 for a
    // guest is the expected "not signed in" response, not a page failure.
    { path: "/api/auth/me", status: 401 },
    ...(options.ignoredFailedRequests ?? []),
  ];

  page.on("console", (message) => {
    if (message.type() !== "error") return;
    if (isExpectedFailedRequest(message, ignoredFailedRequests)) return;
    errors.push(`console: ${message.text()}`);
  });
  page.on("pageerror", (error) => {
    errors.push(`pageerror: ${error.message}`);
  });

  return errors;
}

/** Fails when the document is wider than the viewport (mobile horizontal scroll). */
export async function expectNoHorizontalOverflow(page: Page): Promise<void> {
  const metrics = await page.evaluate(() => {
    const viewport = document.documentElement.clientWidth;
    const documentWidth = document.documentElement.scrollWidth;
    const offenders: string[] = [];

    if (documentWidth > viewport + 1) {
      for (const element of Array.from(document.querySelectorAll<HTMLElement>("body *"))) {
        const rect = element.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) continue;
        if (rect.right > viewport + 1 || rect.left < -1) {
          const style = getComputedStyle(element);
          if (style.position === "fixed") continue;
          const id = element.id ? `#${element.id}` : "";
          const cls = typeof element.className === "string" && element.className ? `.${element.className.split(/\s+/).slice(0, 4).join(".")}` : "";
          offenders.push(`${element.tagName.toLowerCase()}${id}${cls} [${Math.round(rect.left)}..${Math.round(rect.right)}]`);
        }
      }
    }

    return { viewport, documentWidth, offenders: offenders.slice(0, 12) };
  });

  expect(
    metrics.documentWidth,
    `Document width ${metrics.documentWidth}px exceeds viewport ${metrics.viewport}px. Offenders: ${metrics.offenders.join(", ") || "none detected"}`,
  ).toBeLessThanOrEqual(metrics.viewport + 1);
}

/**
 * Scrolls through the whole page so viewport-triggered reveals fire and lazy
 * images start loading, waits briefly for images, then returns to the top.
 * Used before full-page screenshots and accessibility scans.
 */
export async function settlePage(page: Page): Promise<void> {
  await page.evaluate(async () => {
    const step = Math.max(320, Math.floor(window.innerHeight * 0.7));
    const height = document.documentElement.scrollHeight;
    for (let y = 0; y <= height; y += step) {
      window.scrollTo({ top: y, behavior: "instant" });
      await new Promise((resolve) => setTimeout(resolve, 90));
    }
  });
  await page
    .waitForFunction(() => Array.from(document.images).every((image) => image.complete), undefined, {
      timeout: 10_000,
    })
    .catch(() => undefined);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await page.waitForTimeout(900);
}

/** Base URL mirroring playwright.config.ts (used for API helpers on the page context). */
export const E2E_BASE_URL = process.env.E2E_BASE_URL ?? "http://localhost:3000";

/**
 * Registers a fresh customer through the public API so the browser context
 * receives the real httpOnly session cookies (shared with page.request).
 */
export async function registerCustomer(
  page: Page,
  prefix = "e2e.customer",
): Promise<{ email: string; password: string }> {
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const email = `${prefix}.${suffix}@example.com`;
  const password = "Password1";
  const response = await page.request.post(new URL("/api/auth/register", E2E_BASE_URL).toString(), {
    data: { name: "E2E Shopper", email, password },
  });
  expect(response.status(), await response.text()).toBe(201);
  return { email, password };
}

/**
 * Waits until every streamed homepage catalogue section has replaced its
 * skeleton with the seeded demo data (8 featured, 4 offers, 8 categories, 5 stores).
 */
export async function waitForHomeCatalogue(page: Page): Promise<void> {
  await expect(
    page.locator('section[aria-labelledby="featured-heading"] [data-product-card]'),
  ).toHaveCount(8);
  await expect(
    page.locator('section[aria-labelledby="special-offers-heading"] [data-product-card]'),
  ).toHaveCount(4);
  await expect(
    page.locator('section[aria-labelledby="categories-heading"] ul[role="list"] > li'),
  ).toHaveCount(8);
  await expect(
    page.locator('section[aria-labelledby="stores-heading"] [data-store-card]'),
  ).toHaveCount(5);
}

/**
 * Reads the visible product slugs rendered in a container, in DOM order.
 * `:visible` skips cached route trees Next keeps hidden in the DOM after a
 * client-side navigation (e.g. home -> shop).
 */
export async function productSlugsIn(container: ReturnType<Page["locator"]>): Promise<string[]> {
  return container
    .locator("[data-product-card]:visible")
    .evaluateAll((cards) => cards.map((card) => card.getAttribute("data-product-card") ?? ""));
}

/** Saves a full-page screenshot under test-results/screenshots for visual QA. */
export async function saveScreenshot(
  page: Page,
  testInfo: TestInfo,
  name: string,
  options: { fullPage?: boolean } = {},
): Promise<string> {
  const directory = path.resolve(process.cwd(), "test-results", "screenshots");
  fs.mkdirSync(directory, { recursive: true });
  const filePath = path.join(directory, `${name}-${testInfo.project.name}.png`);
  await page.screenshot({ path: filePath, fullPage: options.fullPage ?? true, animations: "disabled" });
  await testInfo.attach(`${name}-${testInfo.project.name}`, { path: filePath, contentType: "image/png" });
  return filePath;
}

/**
 * Runs axe-core (WCAG 2.1 A/AA) and fails on any serious or critical violation.
 * Pass `include` when auditing an open modal, because axe otherwise blends the
 * dimmed, inert page behind the overlay into the contrast calculation.
 */
export async function expectNoSeriousAxeViolations(
  page: Page,
  context?: string,
  options: { include?: string } = {},
): Promise<void> {
  // Sonner fades toasts in/out with opacity transitions; audit only once any
  // visible toast has finished entering (removed toasts are ignored once gone).
  await page.waitForFunction(() =>
    Array.from(document.querySelectorAll<HTMLElement>("[data-sonner-toast]")).every((toast) => {
      if (toast.dataset.removed === "true") return false;
      return Number.parseFloat(getComputedStyle(toast).opacity) >= 0.99;
    }),
  );

  let builder = new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]);
  if (options.include) builder = builder.include(options.include);
  const results = await builder.analyze();

  const serious = results.violations.filter(
    (violation) => violation.impact === "serious" || violation.impact === "critical",
  );

  expect(
    serious,
    `axe violations${context ? ` (${context})` : ""}: ${JSON.stringify(
      serious.map((violation) => ({
        id: violation.id,
        impact: violation.impact,
        help: violation.help,
        nodes: violation.nodes.slice(0, 4).map((node) => ({
          target: node.target.join(" "),
          summary: node.failureSummary,
        })),
      })),
      null,
      2,
    )}`,
  ).toEqual([]);

  const moderate = results.violations.filter((violation) => violation.impact !== "serious" && violation.impact !== "critical");
  if (moderate.length > 0) {
    console.warn(
      `[axe:${context ?? page.url()}] non-blocking (${moderate.map((v) => `${v.id}:${v.impact}`).join(", ")})`,
    );
  }
}

/**
 * Reads a definition list rendered as repeated `dt` + `dd` pairs (cart, checkout,
 * order, payment and profile summaries) into a label → value map.
 */
export async function readDefinitionList(
  list: ReturnType<Page["locator"]>,
): Promise<Record<string, string>> {
  return list.evaluate((element) =>
    Object.fromEntries(
      Array.from(element.querySelectorAll("dt")).map((term) => {
        const value = term.nextElementSibling;
        return [
          (term.textContent ?? "").trim(),
          value?.tagName === "DD" ? (value.textContent ?? "").trim() : "",
        ];
      }),
    ),
  );
}

/** True when the heading or any ancestor carries a reduced / zero opacity or transform. */
export async function hasHiddenMotionAncestor(page: Page, selector: string): Promise<boolean> {
  return page.locator(selector).first().evaluate((element) => {
    let node: HTMLElement | null = element as HTMLElement;
    while (node && node !== document.body) {
      const style = getComputedStyle(node);
      if (style.opacity !== "1" || style.transform !== "none") return true;
      node = node.parentElement;
    }
    return false;
  });
}
