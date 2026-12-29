import { Buffer } from "node:buffer";

import { expect, test, type Page } from "@playwright/test";

import {
  collectPageErrors,
  E2E_BASE_URL,
  expectNoHorizontalOverflow,
  expectNoSeriousAxeViolations,
  readDefinitionList,
  registerCustomer,
} from "./helpers";

const MANAGER_EMAIL = "manager.e2e@nityobazar.test";
const MANAGER_PASSWORD = "Password1";

// Smallest valid PNG (1x1 transparent pixel): the server checks the image
// signature before reporting the missing Cloudinary configuration.
const ONE_PIXEL_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
  "base64",
);

const UPLOAD_NOT_CONFIGURED =
  "Image uploads aren't configured on this server yet. Paste a photo URL instead.";

async function loginAsManager(page: Page): Promise<void> {
  const response = await page.request.post(new URL("/api/auth/login", E2E_BASE_URL).toString(), {
    data: { email: MANAGER_EMAIL, password: MANAGER_PASSWORD },
  });
  expect(response.status(), await response.text()).toBe(200);
}

type FreshTomatoesStock = { id: string; stock: number };

async function readFreshTomatoes(page: Page): Promise<FreshTomatoesStock> {
  const response = await page.request.get(
    new URL("/api/products/fresh-tomatoes", E2E_BASE_URL).toString(),
  );
  expect(response.status(), await response.text()).toBe(200);
  const body = (await response.json()) as {
    data: { product: { id: string; stock: number } };
  };
  return { id: body.data.product.id, stock: body.data.product.stock };
}

async function createCodOrder(
  page: Page,
): Promise<{ id: string; orderNumber: string; total: number }> {
  const product = await readFreshTomatoes(page);
  const cartResponse = await page.request.post(
    new URL("/api/cart/items", E2E_BASE_URL).toString(),
    { data: { productId: product.id, quantity: 1 } },
  );
  expect(cartResponse.status(), await cartResponse.text()).toBe(200);

  const orderResponse = await page.request.post(
    new URL("/api/orders", E2E_BASE_URL).toString(),
    {
      data: {
        mode: "place",
        paymentMethod: "cod",
        deliveryAddress: {
          name: "Ayesha Rahman",
          phone: "+8801711000101",
          address: "House 12, Road 5, Dhanmondi",
          city: "Dhaka",
          note: "Call before arriving",
        },
      },
    },
  );
  expect(orderResponse.status(), await orderResponse.text()).toBe(201);
  const body = (await orderResponse.json()) as {
    data: {
      orders: Array<{ id: string; orderNumber: string; total: number }>;
    };
  };
  const order = body.data.orders[0];
  expect(order).toBeDefined();
  if (!order) throw new Error("Order placement did not return an order.");
  expect(order.total).toBe(11200);
  return order;
}

test.describe("Store manager workspace", () => {
  test.setTimeout(120_000);

  test("guards manager routes, shows role notices and links manager navigation", async ({
    page,
    isMobile,
  }) => {
    const errors = collectPageErrors(page);

    // --- Guests are sent to login with the intended path preserved ----------
    await page.goto("/manager");
    await expect(page).toHaveURL(/\/login\?/);
    expect(new URL(page.url()).pathname).toBe("/login");
    expect(new URL(page.url()).searchParams.get("next")).toBe("/manager");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Log in to NityoBazar");

    const guestOrderId = "507f1f77bcf86cd799439011";
    await page.goto(`/manager/orders/${guestOrderId}`);
    await expect(page).toHaveURL(/\/login\?/);
    expect(new URL(page.url()).pathname).toBe("/login");
    expect(new URL(page.url()).searchParams.get("next")).toBe(
      `/manager/orders/${guestOrderId}`,
    );

    // --- Signed-in customers see the manager-only notice on every page ------
    const { email } = await registerCustomer(page, "e2e.manager.guard");
    for (const route of [
      "/manager",
      "/manager/store",
      "/manager/products/new",
      "/manager/orders",
      "/manager/profile",
    ]) {
      await page.goto(route);
      await expect(
        page.getByRole("heading", {
          level: 1,
          name: "This workspace is for NityoBazar store managers.",
        }),
      ).toBeVisible();
      await expect(
        page.getByText("Store managers only", { exact: true }).filter({ visible: true }),
      ).toBeVisible();
      await expect(
        page
          .getByText(`You're signed in as a customer (${email}).`)
          .filter({ visible: true }),
      ).toBeVisible();
    }
    await expect(page.getByRole("link", { name: "Go to my dashboard" })).toHaveAttribute(
      "href",
      "/dashboard",
    );
    await expect(page.getByRole("link", { name: "Manage your profile" })).toHaveAttribute(
      "href",
      "/dashboard/profile",
    );

    // --- Managers see a customer-only notice with a way back to their store --
    await loginAsManager(page);
    await page.goto("/dashboard");
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: "This dashboard is for NityoBazar shoppers.",
      }),
    ).toBeVisible();
    await expect(
      page.getByText(/You're signed in as a store manager/).filter({ visible: true }),
    ).toBeVisible();
    const workspaceLink = page.getByRole("link", { name: "Open manager workspace" });
    await expect(workspaceLink).toHaveAttribute("href", "/manager");
    await workspaceLink.click();
    await expect(page).toHaveURL(/\/manager$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Store overview");
    await expect(
      page.locator('section[aria-labelledby="assigned-store-heading"]'),
    ).toContainText("Shonali Bazar");

    // --- Account navigation points managers at their workspace and profile --
    if (isMobile) {
      await page.getByRole("button", { name: "Open navigation menu" }).click();
      const dialog = page.getByRole("dialog", { name: "NityoBazar navigation menu" });
      await expect(dialog).toBeVisible();
      await expect(dialog.getByRole("link", { name: "My profile" })).toHaveAttribute(
        "href",
        "/manager/profile",
      );
      const mobilePrimary = dialog.getByRole("navigation", { name: "Mobile primary" });
      await expect(mobilePrimary.getByRole("link", { name: "Dashboard" })).toHaveAttribute(
        "href",
        "/manager",
      );
      await page.keyboard.press("Escape");
      await expect(dialog).toHaveCount(0);
    } else {
      await page.getByRole("button", { name: /open account menu$/ }).click();
      const menu = page.getByRole("menu");
      await expect(menu).toBeVisible();
      await expect(menu.getByRole("menuitem", { name: "Dashboard" })).toHaveAttribute(
        "href",
        "/manager",
      );
      await expect(menu.getByRole("menuitem", { name: "My profile" })).toHaveAttribute(
        "href",
        "/manager/profile",
      );
      await page.keyboard.press("Escape");
      await expect(menu).toHaveCount(0);
    }

    expect(errors).toEqual([]);
  });

  test("shows the manager overview and manages store products, inventory and deletion", async ({
    page,
  }) => {
    const errors = collectPageErrors(page, {
      ignoredFailedRequests: [{ path: "/api/uploads/image", status: 503 }],
    });
    const suffix = `${Date.now().toString(36)}${Math.floor(Math.random() * 1000)}`;
    const productName = `E2E Manager Product ${suffix}`;
    const editedName = `${productName} Updated`;
    let createdProductId: string | null = null;

    try {
      await loginAsManager(page);

      // --- Overview ----------------------------------------------------------
      await page.goto("/manager");
      await expect(page.getByRole("heading", { level: 1 })).toHaveText("Store overview");
      await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute(
        "content",
        /noindex/,
      );

      const assignedStore = page.locator('section[aria-labelledby="assigned-store-heading"]');
      await expect(assignedStore.getByRole("heading", { level: 2 })).toHaveText(
        "Shonali Bazar",
      );
      await expect(assignedStore.getByText("Active", { exact: true })).toBeVisible();
      await expect(assignedStore.getByText("House 27, Road 8, Dhanmondi, Dhaka 1209")).toBeVisible();
      await expect(assignedStore.getByText("+880 1711-000101")).toBeVisible();
      await expect(assignedStore.getByRole("link", { name: "My store" })).toHaveAttribute(
        "href",
        "/manager/store",
      );
      await expect(
        assignedStore.getByRole("link", { name: "View public store page" }),
      ).toHaveAttribute("href", "/stores/shonali-bazar");

      const statCards = page.locator('section[aria-label="Store statistics"] > div');
      await expect(statCards).toHaveCount(8);
      const stats = await statCards.evaluateAll((cards) =>
        cards.map((card) => {
          const paragraphs = Array.from(card.querySelectorAll(":scope > p")).map((paragraph) =>
            (paragraph.textContent ?? "").trim(),
          );
          return { value: paragraphs[0] ?? "", label: paragraphs[1] ?? "" };
        }),
      );
      expect(stats.map((stat) => stat.label)).toEqual([
        "Total products",
        "Available products",
        "Low stock",
        "Out of stock",
        "Total orders",
        "Pending orders",
        "Completed orders",
        "Total sales",
      ]);
      expect(stats[0]?.value).toBe("9");
      expect(stats[1]?.value).toBe("8");
      expect(stats[4]?.value).toMatch(/^\d+$/);
      expect(stats[7]?.value).toMatch(/^৳[\d,]+(?:\.\d{2})?$/);

      const recent = page.locator('section[aria-labelledby="recent-orders-heading"]');
      await expect(recent.getByRole("heading", { level: 2 })).toHaveText("Recent orders");
      await expect(recent.getByRole("link", { name: "View all orders" })).toHaveAttribute(
        "href",
        "/manager/orders",
      );

      await expectNoHorizontalOverflow(page);
      await expectNoSeriousAxeViolations(page, "manager overview");

      // --- Store details saved unchanged ------------------------------------
      await page.goto("/manager/store");
      await expect(page.getByRole("heading", { level: 1 })).toHaveText("My store");
      await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute(
        "content",
        /noindex/,
      );

      const detailsSection = page.locator('section[aria-labelledby="store-details-heading"]');
      await expect(detailsSection.getByRole("heading", { level: 2 })).toHaveText(
        "Store details",
      );
      await expect(page.locator("#store-name")).toHaveValue("Shonali Bazar");
      await expect(page.locator("#store-phone")).toHaveValue("+880 1711-000101");
      await expect(page.locator("#store-address")).toHaveValue(
        "House 27, Road 8, Dhanmondi, Dhaka 1209",
      );
      await expect(page.locator("#store-opening-hours")).toHaveValue(
        "Daily · 8:00 AM – 10:00 PM",
      );
      expect(await readDefinitionList(detailsSection.locator("dl"))).toMatchObject({
        Products: "9",
        Active: "9",
        "Out of stock": "1",
      });
      await expect(
        detailsSection.getByRole("link", { name: "View public page" }),
      ).toHaveAttribute("href", "/stores/shonali-bazar");

      await detailsSection.getByRole("button", { name: "Save store details" }).click();
      await expect(
        detailsSection.getByText("Store details updated.", { exact: true }).first(),
      ).toBeVisible();

      await expectNoHorizontalOverflow(page);
      await expectNoSeriousAxeViolations(page, "manager store");

      // --- Create a product (including unconfigured upload feedback) --------
      await page.goto("/manager/products/new");
      await expect(page.getByRole("heading", { level: 1 })).toHaveText("Add product");
      await expect(page.locator("#product-store")).toHaveValue("Shonali Bazar");
      await expect(page.locator("#product-store")).toBeDisabled();
      await expect(page.locator("#product-active")).toBeChecked();

      await page.locator("#product-image-upload").setInputFiles({
        name: "product.png",
        mimeType: "image/png",
        buffer: ONE_PIXEL_PNG,
      });
      await expect(page.getByText(UPLOAD_NOT_CONFIGURED, { exact: true })).toBeVisible();
      await expect(page.locator("#product-image-url")).toHaveValue("");

      await page.locator("#product-name").fill(productName);
      await page.locator("#product-category").selectOption({ label: "Fresh Vegetables" });
      await page.locator("#product-description").fill(
        "Fresh seasonal vegetables listed by the E2E store manager.",
      );
      await page.locator("#product-unit").fill("1 kg");
      await page.locator("#product-regular-price").fill("100");
      await page.locator("#product-discounted-price").fill("80");
      await page.locator("#product-stock").fill("5");
      await page.locator("#product-low-stock").fill("3");
      await page.getByRole("button", { name: "Add product", exact: true }).click();

      await expect(page).toHaveURL(/\/manager\/store$/);
      await expect(page.getByText("Product added.", { exact: true }).first()).toBeVisible();

      // Record the id for cleanup if a later assertion fails.
      const lookupResponse = await page.request.get(
        new URL(
          `/api/manager/products?q=${encodeURIComponent(productName)}&limit=12`,
          E2E_BASE_URL,
        ).toString(),
      );
      expect(lookupResponse.status(), await lookupResponse.text()).toBe(200);
      const lookupBody = (await lookupResponse.json()) as {
        data: { products: Array<{ id: string }> };
      };
      createdProductId = lookupBody.data.products[0]?.id ?? null;

      // --- Search, verify pricing/discount/stock and update inventory -------
      const filters = page.getByRole("form", { name: "Product filters" });
      await page.locator("#manager-product-search").fill(productName);
      await filters.getByRole("button", { name: "Search", exact: true }).click();

      const productCard = page.getByRole("article", { name: productName, exact: true });
      await expect(productCard).toBeVisible();
      await expect(productCard).toContainText("Fresh Vegetables · 1 kg");
      await expect(productCard).toContainText("৳80");
      await expect(productCard).toContainText("৳100");
      await expect(productCard).toContainText("-20%");
      await expect(productCard.getByText("In stock", { exact: true })).toBeVisible();
      await expect(productCard).toContainText("Stock 5 · Low-stock alert at 3");

      await page.getByLabel(`Stock for ${productName}`).fill("2");
      await page.getByLabel(`Low-stock threshold for ${productName}`).fill("3");
      await productCard.getByRole("button", { name: "Save stock" }).click();
      await expect(
        page.getByText(`Inventory updated for ${productName}.`, { exact: true }).first(),
      ).toBeVisible();
      await expect(productCard.getByText("Low stock", { exact: true })).toBeVisible();
      await expect(productCard).toContainText("Stock 2 · Low-stock alert at 3");

      // --- Edit product details (stock stays inventory-only) ----------------
      await productCard.getByRole("link", { name: `Edit ${productName}` }).click();
      await expect(page).toHaveURL(/\/manager\/products\/[a-f0-9]{24}\/edit$/);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText("Edit product");
      await expect(page.locator("#product-name:visible")).toHaveValue(productName);
      await expect(page.locator("#product-store:visible")).toHaveValue("Shonali Bazar");
      await expect(page.locator("#product-stock:visible")).toHaveCount(0);
      await expect(
        page.getByText("Current stock: 2", { exact: true }).filter({ visible: true }),
      ).toBeVisible();

      await page.locator("#product-name:visible").fill(editedName);
      await page.locator("#product-regular-price:visible").fill("120");
      await page.locator("#product-discounted-price:visible").fill("90");
      await page.getByRole("button", { name: "Save changes", exact: true }).click();

      await expect(page).toHaveURL(/\/manager\/store$/);
      await expect(page.getByText("Product updated.", { exact: true }).first()).toBeVisible();

      await page.locator("#manager-product-search:visible").fill(editedName);
      await filters.getByRole("button", { name: "Search", exact: true }).click();
      const editedCard = page.getByRole("article", { name: editedName, exact: true });
      await expect(editedCard).toBeVisible();
      await expect(editedCard).toContainText("৳90");
      await expect(editedCard).toContainText("৳120");
      await expect(editedCard).toContainText("-25%");
      await expect(editedCard).toContainText("Stock 2 · Low-stock alert at 3");

      // --- Delete with cancel then confirm ----------------------------------
      await editedCard.getByRole("button", { name: `Delete ${editedName}` }).click();
      const deleteConfirm = editedCard.getByRole("group", {
        name: `Confirm delete ${editedName}`,
      });
      await expect(deleteConfirm).toBeVisible();
      await expect(deleteConfirm.getByText(`Delete ${editedName}?`)).toBeVisible();
      await deleteConfirm.getByRole("button", { name: "Keep product" }).click();
      await expect(deleteConfirm).toHaveCount(0);
      await expect(editedCard).toBeVisible();

      await editedCard.getByRole("button", { name: `Delete ${editedName}` }).click();
      await editedCard
        .getByRole("group", { name: `Confirm delete ${editedName}` })
        .getByRole("button", { name: "Yes, delete product" })
        .click();

      await expect(page.getByText("Product deleted.", { exact: true }).first()).toBeVisible();
      createdProductId = null;
      await expect(editedCard).toHaveCount(0);
      await expect(
        page.getByRole("heading", { level: 3, name: "No products match these filters." }),
      ).toBeVisible();

      // Clearing filters restores the original nine-product store catalogue.
      await page.getByRole("button", { name: "Clear filters" }).first().click();
      await expect(page.locator("#manager-product-search")).toHaveValue("");
      await expect(page.getByRole("article")).toHaveCount(9);
      await expect(
        page.getByRole("article", { name: editedName, exact: true }),
      ).toHaveCount(0);

      await expectNoHorizontalOverflow(page);
      await expectNoSeriousAxeViolations(page, "manager store after product changes");
    } finally {
      if (createdProductId) {
        await page.request
          .delete(
            new URL(
              `/api/manager/products/${createdProductId}`,
              E2E_BASE_URL,
            ).toString(),
          )
          .catch(() => undefined);
      }
    }

    expect(errors).toEqual([]);
  });

  test("moves a COD order through the full delivery lifecycle", async ({ page }) => {
    const errors = collectPageErrors(page);

    await registerCustomer(page, "e2e.manager.lifecycle");
    const order = await createCodOrder(page);
    await loginAsManager(page);

    // --- Order list: search, status filter, then open the order ------------
    await page.goto("/manager/orders");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Orders");
    await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute(
      "content",
      /noindex/,
    );

    const orderFilters = page.getByRole("form", { name: "Order filters" });
    await page.locator("#manager-order-search").fill(order.orderNumber);
    await orderFilters.getByRole("button", { name: "Search", exact: true }).click();

    const orderCard = page.getByRole("article", {
      name: `Order ${order.orderNumber}`,
      exact: true,
    });
    await expect(orderCard).toBeVisible();
    await expect(orderCard).toContainText("Pending");
    await expect(orderCard).toContainText("Unpaid");
    await expect(orderCard).toContainText("Cash on delivery");
    await expect(orderCard).toContainText("E2E Shopper");
    await expect(orderCard).toContainText("Deliver to Ayesha Rahman · +8801711000101");
    await expect(orderCard).toContainText("৳112");
    await expect(orderCard).toContainText("1 item");

    await page.locator("#manager-order-status").selectOption("pending");
    await expect(orderCard).toBeVisible();

    await orderCard.getByRole("link", { name: `View order ${order.orderNumber}` }).click();
    await expect(page).toHaveURL(new RegExp(`/manager/orders/${order.id}$`));

    // --- Pending order detail ---------------------------------------------
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(order.orderNumber);
    await expect(page.getByText("Pending", { exact: true }).first()).toBeVisible();

    const statusSection = page.locator('section[aria-labelledby="manager-status-heading"]');
    const paymentSection = page.locator('section[aria-labelledby="manager-payment-heading"]');
    const timelineSection = page.locator('section[aria-labelledby="manager-timeline-heading"]');

    await expect(statusSection.getByRole("heading", { level: 2 })).toHaveText(
      "Update order status",
    );
    await expect(paymentSection.getByText("Cash on delivery", { exact: true })).toBeVisible();
    await expect(paymentSection.getByText("Unpaid", { exact: true }).first()).toBeVisible();
    await expect(
      paymentSection.getByText("Collect ৳112 in cash when the order is delivered.", {
        exact: true,
      }),
    ).toBeVisible();
    await expect(timelineSection.locator("ol > li").first()).toContainText("Pending");
    await expect(timelineSection.locator("ol > li").first()).toContainText("Current");
    await expect(statusSection.getByLabel(/Status note/)).toHaveValue("");
    await expect(statusSection.getByRole("button", { name: "Confirm order" })).toBeEnabled();
    await expect(statusSection.getByRole("button", { name: "Cancel order" })).toBeEnabled();

    // --- Confirm with an optional note ------------------------------------
    await statusSection.getByLabel(/Status note/).fill("Confirmed by E2E manager.");
    await statusSection.getByRole("button", { name: "Confirm order" }).click();
    await expect(
      statusSection.getByText("Order marked as confirmed.", { exact: true }),
    ).toBeVisible();
    await expect(statusSection.getByRole("button", { name: "Start processing" })).toBeVisible();
    await expect(statusSection.getByLabel(/Status note/)).toHaveValue("");
    await expect(timelineSection.getByText("Confirmed by E2E manager.")).toBeVisible();

    // --- Processing -> Ready for delivery -> Out for delivery ---------------
    await statusSection.getByRole("button", { name: "Start processing" }).click();
    await expect(
      statusSection.getByText("Order marked as processing.", { exact: true }),
    ).toBeVisible();
    await expect(
      statusSection.getByRole("button", { name: "Mark ready for delivery" }),
    ).toBeVisible();

    await statusSection.getByRole("button", { name: "Mark ready for delivery" }).click();
    await expect(
      statusSection.getByText("Order marked as ready for delivery.", { exact: true }),
    ).toBeVisible();
    await expect(
      statusSection.getByRole("button", { name: "Mark out for delivery" }),
    ).toBeVisible();

    await statusSection.getByRole("button", { name: "Mark out for delivery" }).click();
    await expect(
      statusSection.getByText("Order marked as out for delivery.", { exact: true }),
    ).toBeVisible();
    await expect(statusSection.getByRole("button", { name: "Mark as delivered" })).toBeVisible();
    await expect(
      paymentSection.getByText(
        "Collect ৳112 in cash on delivery. Marking the order delivered settles the COD payment on the server.",
        { exact: true },
      ),
    ).toBeVisible();
    await expect(paymentSection.getByText("Unpaid", { exact: true }).first()).toBeVisible();

    // --- Delivered settles the COD payment ---------------------------------
    await statusSection.getByRole("button", { name: "Mark as delivered" }).click();
    await expect(
      statusSection.getByText("Order marked as delivered.", { exact: true }),
    ).toBeVisible();
    await expect(
      statusSection.getByText(
        "This order is delivered. No further status changes are available.",
        { exact: true },
      ),
    ).toBeVisible();
    await expect(statusSection.getByRole("group", { name: "Status actions" })).toHaveCount(0);
    await expect(paymentSection.getByText("Paid", { exact: true }).first()).toBeVisible();
    await expect(
      paymentSection.getByText("Cash payment collected for this order.", { exact: true }),
    ).toBeVisible();
    await expect(page.getByText("Delivered", { exact: true }).first()).toBeVisible();

    const lastEvent = timelineSection.locator("ol > li").last();
    await expect(lastEvent).toContainText("Delivered");
    await expect(lastEvent).toContainText("Current");

    await expectNoHorizontalOverflow(page);
    await expectNoSeriousAxeViolations(page, "manager order detail delivered");

    // --- Delivered state persists across a reload --------------------------
    await page.reload();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(order.orderNumber);
    await expect(
      page.locator('section[aria-labelledby="manager-status-heading"]').getByText(
        "This order is delivered. No further status changes are available.",
        { exact: true },
      ),
    ).toBeVisible();
    await expect(
      page
        .locator('section[aria-labelledby="manager-payment-heading"]')
        .getByText("Paid", { exact: true })
        .first(),
    ).toBeVisible();
    await expect(
      page.getByText("Cash payment collected for this order.", { exact: true }),
    ).toBeVisible();
    const reloadedTimeline = page.locator('section[aria-labelledby="manager-timeline-heading"]');
    await expect(reloadedTimeline.getByText("Confirmed by E2E manager.")).toBeVisible();
    await expect(reloadedTimeline.locator("ol > li").last()).toContainText("Delivered");

    expect(errors).toEqual([]);
  });

  test("cancels a confirmed order, explains the confirmation step and restores stock", async ({
    page,
  }) => {
    const errors = collectPageErrors(page);

    await registerCustomer(page, "e2e.manager.cancel");
    const stockBefore = (await readFreshTomatoes(page)).stock;
    const order = await createCodOrder(page);
    expect((await readFreshTomatoes(page)).stock).toBe(stockBefore - 1);
    await loginAsManager(page);

    await page.goto(`/manager/orders/${order.id}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(order.orderNumber);

    const statusSection = page.locator('section[aria-labelledby="manager-status-heading"]');
    const paymentSection = page.locator('section[aria-labelledby="manager-payment-heading"]');
    const timelineSection = page.locator('section[aria-labelledby="manager-timeline-heading"]');

    // Confirm first so cancellation is exercised on a confirmed order.
    await statusSection.getByRole("button", { name: "Confirm order" }).click();
    await expect(
      statusSection.getByText("Order marked as confirmed.", { exact: true }),
    ).toBeVisible();
    await expect(statusSection.getByRole("button", { name: "Start processing" })).toBeVisible();

    // Cancel opens a confirmation panel; keeping the order changes nothing.
    await statusSection.getByRole("button", { name: "Cancel order" }).click();
    let confirmGroup = statusSection.getByRole("group", { name: "Confirm cancellation" });
    await expect(confirmGroup).toBeVisible();
    await expect(
      confirmGroup.getByText(`Cancel order ${order.orderNumber}?`, { exact: true }),
    ).toBeVisible();
    await expect(
      confirmGroup.getByText(/Cancelling returns this order's items to your store stock\./),
    ).toBeVisible();
    await expect(
      confirmGroup.getByText(/The order will be closed as cancelled\./),
    ).toBeVisible();
    await confirmGroup.getByRole("button", { name: "Keep order" }).click();
    await expect(confirmGroup).toHaveCount(0);
    await expect(statusSection.getByRole("button", { name: "Start processing" })).toBeVisible();

    // Confirming cancellation closes the order and restores product stock.
    await statusSection.getByRole("button", { name: "Cancel order" }).click();
    confirmGroup = statusSection.getByRole("group", { name: "Confirm cancellation" });
    await confirmGroup.getByRole("button", { name: "Yes, cancel order" }).click();

    await expect(statusSection.getByText("Order cancelled.", { exact: true })).toBeVisible();
    await expect(
      statusSection.getByText(
        "This order is cancelled. No further status changes are available.",
        { exact: true },
      ),
    ).toBeVisible();
    await expect(statusSection.getByRole("group", { name: "Status actions" })).toHaveCount(0);
    await expect(
      timelineSection.getByText("Cancelled by the store manager.", { exact: true }),
    ).toBeVisible();
    await expect(paymentSection.getByText("Unpaid", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("Cancelled", { exact: true }).first()).toBeVisible();

    const lastEvent = timelineSection.locator("ol > li").last();
    await expect(lastEvent).toContainText("Cancelled");
    await expect(lastEvent).toContainText("Current");
    await expect
      .poll(async () => (await readFreshTomatoes(page)).stock)
      .toBe(stockBefore);

    await expectNoHorizontalOverflow(page);
    await expectNoSeriousAxeViolations(page, "manager order detail cancelled");

    // Cancelled state persists across a reload.
    await page.reload();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(order.orderNumber);
    await expect(
      page.locator('section[aria-labelledby="manager-timeline-heading"]').getByText(
        "Cancelled by the store manager.",
        { exact: true },
      ),
    ).toBeVisible();
    await expect(
      page
        .locator('section[aria-labelledby="manager-status-heading"]')
        .getByText("This order is cancelled. No further status changes are available.", {
          exact: true,
        }),
    ).toBeVisible();

    expect(errors).toEqual([]);
  });

  test("updates manager profile details, reports upload unconfigured and rejects a wrong password", async ({
    page,
  }) => {
    const errors = collectPageErrors(page, {
      ignoredFailedRequests: [
        { path: "/api/uploads/image", status: 503 },
        { path: "/api/users/me/password", status: 400 },
      ],
    });
    await loginAsManager(page);

    await page.goto("/manager/profile");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Manager profile");
    await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute(
      "content",
      /noindex/,
    );
    await expect(
      page.getByRole("heading", { name: "Delivery addresses" }),
    ).toHaveCount(0);
    await expect(page.getByText("No saved addresses yet.")).toHaveCount(0);

    const summaryAside = page.locator("aside").filter({
      has: page.locator("dt", { hasText: "Member since" }),
    });
    await expect(summaryAside).toContainText("E2E Store Manager");
    await expect(summaryAside).toContainText(MANAGER_EMAIL);
    await expect(summaryAside.getByText("Store manager", { exact: true })).toBeVisible();
    await expect(summaryAside.getByText("Email & password", { exact: true })).toBeVisible();
    await expect(summaryAside).not.toContainText("Saved addresses");

    // --- Profile details + phone update ------------------------------------
    const detailsSection = page.locator('section[aria-labelledby="profile-details-heading"]');
    await expect(detailsSection.getByRole("heading", { level: 2 })).toHaveText(
      "Profile details",
    );
    await expect(page.locator("#profile-name")).toHaveValue("E2E Store Manager");
    await page.locator("#profile-phone").fill("+8801711000199");
    await detailsSection.getByRole("button", { name: "Save changes" }).click();
    await expect(
      detailsSection.getByText("Profile updated.", { exact: true }).first(),
    ).toBeVisible();
    expect(await readDefinitionList(summaryAside.locator("dl"))).toMatchObject({
      Phone: "+8801711000199",
    });

    // --- Upload is explicitly unconfigured --------------------------------
    await page.locator("#profile-photo-upload").setInputFiles({
      name: "avatar.png",
      mimeType: "image/png",
      buffer: ONE_PIXEL_PNG,
    });
    await expect(
      detailsSection.getByText(UPLOAD_NOT_CONFIGURED, { exact: true }),
    ).toBeVisible();
    await expect(page.locator("#profile-photo-url")).toHaveValue("");

    // --- Wrong current password is rejected without changing the password --
    const passwordSection = page.locator('section[aria-labelledby="profile-password-heading"]');
    await expect(passwordSection.getByRole("heading", { level: 2 })).toHaveText("Password");
    await page.locator("#profile-current-password").fill("WrongPass1");
    await page.locator("#profile-new-password").fill("NewPassword1");
    await page.locator("#profile-confirm-password").fill("NewPassword1");
    await passwordSection.getByRole("button", { name: "Change password" }).click();
    await expect(
      passwordSection.getByText("Your current password is incorrect.", { exact: true }),
    ).toBeVisible();
    await expect(page).toHaveURL(/\/manager\/profile$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Manager profile");

    await expectNoHorizontalOverflow(page);
    await expectNoSeriousAxeViolations(page, "manager profile");

    expect(errors).toEqual([]);
  });
});
