import { expect, request as playwrightRequest, test, type Page } from "@playwright/test";

import {
  collectPageErrors,
  E2E_BASE_URL,
  expectNoHorizontalOverflow,
  expectNoSeriousAxeViolations,
  registerCustomer,
} from "./helpers";

const ADMIN_EMAIL = "admin.e2e@nityobazar.test";
const ADMIN_PASSWORD = "Password1";

async function signInAsAdmin(page: Page): Promise<void> {
  const response = await page.request.post(new URL("/api/auth/login", E2E_BASE_URL).toString(), {
    data: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD },
  });
  expect(response.status(), await response.text()).toBe(200);
}

function uniqueSuffix(): string {
  return `${Date.now().toString(36)}${Math.floor(Math.random() * 1000)}`;
}

test.describe("Admin workspace", () => {
  test.setTimeout(120_000);

  test("guards /admin, shows role notices and signs administrators in to the overview", async ({
    page,
    isMobile,
  }) => {
    const errors = collectPageErrors(page);

    // --- Guests are sent to login with the intended path preserved ----------
    for (const route of ["/admin", "/admin/managers", "/admin/stores"]) {
      await page.goto(route);
      await expect(page).toHaveURL(/\/login\?/);
      expect(new URL(page.url()).pathname).toBe("/login");
      expect(new URL(page.url()).searchParams.get("next")).toBe(route);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText("Log in to NityoBazar");
    }

    // --- Signed-in customers see the admin-only notice ----------------------
    const { email } = await registerCustomer(page, "e2e.admin.guard");
    await page.goto("/admin");
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: "This workspace is for NityoBazar administrators.",
      }),
    ).toBeVisible();
    await expect(
      page.getByText("Administrators only", { exact: true }).filter({ visible: true }),
    ).toBeVisible();
    await expect(
      page.getByText(`You're signed in as a customer (${email}).`).filter({ visible: true }),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: "Go to my dashboard" })).toHaveAttribute(
      "href",
      "/dashboard",
    );
    await expect(page.getByRole("link", { name: "Manage your profile" })).toHaveAttribute(
      "href",
      "/dashboard/profile",
    );
    await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute(
      "content",
      /noindex/,
    );
    await expectNoHorizontalOverflow(page);
    await expectNoSeriousAxeViolations(page, "admin-only notice");

    // --- The admin logs in through the shared login page and lands on /admin
    const logout = await page.request.post(
      new URL("/api/auth/logout", E2E_BASE_URL).toString(),
    );
    expect(logout.status(), await logout.text()).toBe(200);

    await page.goto("/login");
    await page.locator("#login-email").fill(ADMIN_EMAIL);
    await page.locator("#login-password").fill(ADMIN_PASSWORD);
    await page.getByRole("button", { name: "Log in", exact: true }).click();

    await expect(page).toHaveURL(/\/admin$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Platform overview");

    const adminNav = page.getByRole("navigation", { name: "Admin workspace" });
    const tabs = [
      ["Overview", "/admin"],
      ["Managers", "/admin/managers"],
      ["Stores", "/admin/stores"],
      ["Categories", "/admin/categories"],
      ["Transactions", "/admin/transactions"],
      ["Profile", "/admin/profile"],
    ] as const;
    for (const [label, href] of tabs) {
      await expect(adminNav.getByRole("link", { name: label, exact: true })).toHaveAttribute(
        "href",
        href,
      );
    }
    await expect(adminNav.getByRole("link", { name: "Overview" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await expect(page.getByRole("link", { name: "Review managers" })).toHaveAttribute(
      "href",
      "/admin/managers",
    );

    // --- Overview statistics, recent orders and analytics render -------------
    const statistics = page.getByRole("region", { name: "Platform statistics" });
    await expect(statistics.getByText("Total revenue")).toBeVisible();
    await expect(statistics.getByText("Active stores")).toBeVisible();
    await expect(statistics.getByText("5 stores total")).toBeVisible();
    await expect(statistics.getByText("Active products")).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: "Recent orders" })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: "Catalogue health" })).toBeVisible();
    await expect(
      page.getByRole("heading", { level: 2, name: "Sales & order trends" }),
    ).toBeVisible();
    await expect(
      page.getByRole("img", { name: "Revenue per day for the last 14 days" }),
    ).toBeVisible();
    await expect(
      page.getByRole("img", { name: "Total orders grouped by current order status" }),
    ).toBeVisible();

    await page.locator("#admin-analytics-range").selectOption("7");
    await expect(
      page.getByRole("img", { name: "Revenue per day for the last 7 days" }),
    ).toBeVisible();

    await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute(
      "content",
      /noindex/,
    );

    // --- Account navigation points administrators at /admin and /admin/profile
    if (isMobile) {
      await page.getByRole("button", { name: "Open navigation menu" }).click();
      const dialog = page.getByRole("dialog", { name: "NityoBazar navigation menu" });
      await expect(dialog).toBeVisible();
      await expect(dialog.getByRole("link", { name: "My profile" })).toHaveAttribute(
        "href",
        "/admin/profile",
      );
      const mobilePrimary = dialog.getByRole("navigation", { name: "Mobile primary" });
      await expect(mobilePrimary.getByRole("link", { name: "Dashboard" })).toHaveAttribute(
        "href",
        "/admin",
      );
      await page.keyboard.press("Escape");
      await expect(dialog).toHaveCount(0);
    } else {
      await page.getByRole("button", { name: /open account menu$/ }).click();
      const menu = page.getByRole("menu");
      await expect(menu).toBeVisible();
      await expect(menu.getByRole("menuitem", { name: "Dashboard" })).toHaveAttribute(
        "href",
        "/admin",
      );
      await expect(menu.getByRole("menuitem", { name: "My profile" })).toHaveAttribute(
        "href",
        "/admin/profile",
      );
      await page.keyboard.press("Escape");
      await expect(menu).toHaveCount(0);
    }

    await expectNoHorizontalOverflow(page);
    await expectNoSeriousAxeViolations(page, "admin workspace");
    expect(errors).toEqual([]);
  });

  test("approves, deactivates and reactivates a manager application on /admin/managers", async ({
    page,
  }) => {
    const errors = collectPageErrors(page);
    const suffix = uniqueSuffix();
    const managerName = `E2E Pending Manager ${suffix}`;
    const managerEmail = `e2e.admin.manager.${suffix}@example.com`;
    const managerPassword = "Password1";
    const api = await playwrightRequest.newContext({ baseURL: E2E_BASE_URL });

    try {
      // A public manager application starts pending and cannot sign in yet.
      const register = await api.post("/api/auth/register", {
        data: {
          name: managerName,
          email: managerEmail,
          password: managerPassword,
          role: "manager",
        },
      });
      expect(register.status(), await register.text()).toBe(201);
      const registerBody = (await register.json()) as {
        data: { requiresApproval: boolean };
      };
      expect(registerBody.data.requiresApproval).toBe(true);

      const pendingLogin = await api.post("/api/auth/login", {
        data: { email: managerEmail, password: managerPassword },
      });
      expect(pendingLogin.status(), await pendingLogin.text()).toBe(403);
      expect(((await pendingLogin.json()) as { error: { code: string } }).error.code).toBe(
        "ACCOUNT_PENDING_APPROVAL",
      );

      await signInAsAdmin(page);
      await page.goto("/admin/managers");
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(
        "Manager approvals & access",
      );
      await expect(
        page.getByRole("navigation", { name: "Admin workspace" }).getByRole("link", {
          name: "Managers",
          exact: true,
        }),
      ).toHaveAttribute("aria-current", "page");
      await expect(page.getByRole("link", { name: "My profile" })).toHaveAttribute(
        "href",
        "/admin/profile",
      );

      const accounts = page.locator('section[aria-labelledby="manager-accounts-heading"]');
      await expect(accounts.getByRole("heading", { level: 2 })).toHaveText(
        "Store manager accounts",
      );
      await expect(accounts.getByText("manager.e2e@nityobazar.test", { exact: true })).toBeVisible();
      await expect(accounts.getByRole("link", { name: "Stores workspace" })).toHaveAttribute(
        "href",
        "/admin/stores",
      );

      // --- Search narrows the list to the new pending application -----------
      await page.locator("#admin-manager-search").fill(managerEmail);
      await accounts.getByRole("button", { name: "Search", exact: true }).click();
      await expect(accounts.getByRole("status")).toHaveText("1 manager found");

      const row = accounts.locator("ul > li").filter({ hasText: managerEmail });
      await expect(row).toHaveCount(1);
      await expect(row.getByText(managerName, { exact: true })).toBeVisible();
      await expect(row.getByText("Pending approval", { exact: true })).toBeVisible();

      // --- Approve the pending manager --------------------------------------
      await row.getByRole("button", { name: `Approve ${managerName}` }).click();
      await expect(row.getByText("Active", { exact: true })).toBeVisible();
      await expect(page.getByText(`${managerName} can now sign in.`)).toBeVisible();

      await api.clearCookies();
      const approvedLogin = await api.post("/api/auth/login", {
        data: { email: managerEmail, password: managerPassword },
      });
      expect(approvedLogin.status(), await approvedLogin.text()).toBe(200);

      // --- Deactivation asks for confirmation and blocks sign-in ------------
      await row.getByRole("button", { name: `Deactivate ${managerName}` }).click();
      let confirm = row.getByRole("group", {
        name: `Confirm deactivation for ${managerName}`,
      });
      await expect(confirm).toBeVisible();
      await confirm.getByRole("button", { name: "Cancel" }).click();
      await expect(confirm).toHaveCount(0);
      await expect(row.getByText("Active", { exact: true })).toBeVisible();

      await row.getByRole("button", { name: `Deactivate ${managerName}` }).click();
      confirm = row.getByRole("group", { name: `Confirm deactivation for ${managerName}` });
      await confirm.getByRole("button", { name: "Confirm deactivate" }).click();
      await expect(row.getByText("Inactive", { exact: true })).toBeVisible();
      await expect(page.getByText(`${managerName} has been deactivated.`)).toBeVisible();

      await api.clearCookies();
      const inactiveLogin = await api.post("/api/auth/login", {
        data: { email: managerEmail, password: managerPassword },
      });
      expect(inactiveLogin.status(), await inactiveLogin.text()).toBe(403);
      expect(((await inactiveLogin.json()) as { error: { code: string } }).error.code).toBe(
        "ACCOUNT_INACTIVE",
      );

      // --- Reactivating restores sign-in ------------------------------------
      await row.getByRole("button", { name: `Reactivate ${managerName}` }).click();
      await expect(row.getByText("Active", { exact: true })).toBeVisible();

      await api.clearCookies();
      const reactivatedLogin = await api.post("/api/auth/login", {
        data: { email: managerEmail, password: managerPassword },
      });
      expect(reactivatedLogin.status(), await reactivatedLogin.text()).toBe(200);

      await expectNoHorizontalOverflow(page);
      await expectNoSeriousAxeViolations(page, "admin managers");
      expect(errors).toEqual([]);
    } finally {
      await api.dispose();
    }
  });

  test("creates, edits and deletes a store while protecting stores with dependencies", async ({
    page,
  }) => {
    const errors = collectPageErrors(page, {
      // The seeded store cannot be deleted and intentionally returns 409.
      ignoredFailedRequests: [{ path: /^\/api\/admin\/stores\/[a-f\d]{24}$/, status: 409 }],
    });
    const suffix = uniqueSuffix();
    const storeName = `E2E Fresh ${suffix}`;
    const storeSlug = `e2e-fresh-${suffix}`;
    const updatedName = `${storeName} Updated`;

    await signInAsAdmin(page);
    await page.goto("/admin/stores");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Stores");
    await expect(
      page.getByRole("navigation", { name: "Admin workspace" }).getByRole("link", {
        name: "Stores",
        exact: true,
      }),
    ).toHaveAttribute("aria-current", "page");

    const storesSection = page.locator('section[aria-labelledby="admin-stores-heading"]');
    await expect(storesSection.getByRole("heading", { level: 2 })).toHaveText("Stores");
    await expect(page.getByRole("link", { name: "View page" }).first()).toBeVisible();

    // --- Create a store -----------------------------------------------------
    await page.getByRole("button", { name: "New store" }).first().click();
    await expect(page.getByRole("heading", { name: "Create a store" })).toBeVisible();
    await page.locator("#admin-store-name").fill(storeName);
    await page.locator("#admin-store-slug").fill(storeSlug);
    await page.locator("#admin-store-address").fill("House 9, Road 4, Uttara, Dhaka");
    await page.locator("#admin-store-phone").fill("+8801711223344");
    await page.locator("#admin-store-opening-hours").fill("8:00 AM - 10:00 PM");
    await page.getByRole("button", { name: "Create store" }).click();

    await expect(page.getByText(`${storeName} created.`)).toBeVisible();
    await expect(page.getByRole("heading", { name: "Create a store" })).toHaveCount(0);
    const createdRow = storesSection.locator("ul > li").filter({ hasText: storeName });
    await expect(createdRow).toHaveCount(1);
    await expect(createdRow).toContainText(`/${storeSlug}`);
    await expect(createdRow).toContainText("Unassigned manager");
    await expect(
      createdRow.getByRole("link", { name: "View page" }),
    ).toHaveAttribute("href", `/stores/${storeSlug}`);

    // --- Edit the store -----------------------------------------------------
    await createdRow.getByRole("button", { name: `Edit ${storeName}` }).click();
    await expect(page.getByRole("heading", { name: storeName })).toBeVisible();
    await page.locator("#admin-store-name").fill(updatedName);
    await page.getByRole("button", { name: "Save changes" }).click();

    await expect(page.getByText(`${updatedName} updated.`)).toBeVisible();
    const updatedRow = storesSection.locator("ul > li").filter({ hasText: updatedName });
    await expect(updatedRow).toHaveCount(1);
    await expect(updatedRow).toContainText(`/${storeSlug}`);

    // --- Delete the unused store -------------------------------------------
    await updatedRow.getByRole("button", { name: `Delete ${updatedName}` }).click();
    const confirmDelete = page.getByRole("group", {
      name: `Confirm deletion for ${updatedName}`,
    });
    await expect(confirmDelete).toContainText(
      "Stores with products or orders cannot be deleted.",
    );
    await confirmDelete.getByRole("button", { name: "Confirm delete" }).click();
    await expect(page.getByText(`${updatedName} deleted.`)).toBeVisible();
    await expect(updatedRow).toHaveCount(0);

    // --- A store with products/orders cannot be deleted ---------------------
    const seededRow = storesSection.locator("ul > li").filter({ hasText: "Shonali Bazar" });
    await expect(seededRow).toHaveCount(1);
    await seededRow.getByRole("button", { name: "Delete Shonali Bazar" }).click();
    const conflictConfirm = page.getByRole("group", {
      name: "Confirm deletion for Shonali Bazar",
    });
    await conflictConfirm.getByRole("button", { name: "Confirm delete" }).click();
    await expect(
      page.getByText(
        "This store still has products or orders. Remove or reassign them before deleting the store.",
      ),
    ).toBeVisible();
    await expect(seededRow).toHaveCount(1);
    await conflictConfirm.getByRole("button", { name: "Cancel" }).click();
    await expect(conflictConfirm).toHaveCount(0);

    await expectNoHorizontalOverflow(page);
    await expectNoSeriousAxeViolations(page, "admin stores");
    expect(errors).toEqual([]);
  });

  test("creates, edits and deletes a category while protecting categories with products", async ({
    page,
  }) => {
    const errors = collectPageErrors(page, {
      // The seeded category cannot be deleted and intentionally returns 409.
      ignoredFailedRequests: [{ path: /^\/api\/admin\/categories\/[a-f\d]{24}$/, status: 409 }],
    });
    const suffix = uniqueSuffix();
    const categoryName = `E2E Pantry ${suffix}`;
    const categorySlug = `e2e-pantry-${suffix}`;
    const updatedName = `${categoryName} Updated`;

    await signInAsAdmin(page);
    await page.goto("/admin/categories");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Categories");
    await expect(
      page.getByRole("navigation", { name: "Admin workspace" }).getByRole("link", {
        name: "Categories",
        exact: true,
      }),
    ).toHaveAttribute("aria-current", "page");

    const categoriesSection = page.locator('section[aria-labelledby="admin-categories-heading"]');
    await expect(categoriesSection.getByRole("heading", { level: 2 })).toHaveText(
      "Product categories",
    );
    await expect(categoriesSection.locator("ul > li").first()).toBeVisible();

    // --- Create a category --------------------------------------------------
    await page.getByRole("button", { name: "New category" }).first().click();
    await expect(page.getByRole("heading", { name: "Create a category" })).toBeVisible();
    await page.locator("#admin-category-name").fill(categoryName);
    await page.locator("#admin-category-slug").fill(categorySlug);
    await page.locator("#admin-category-description").fill("E2E temporary pantry category.");
    await page.locator("#admin-category-icon").fill("basket");
    await page.locator("#admin-category-sort-order").fill("99");
    await page.getByRole("button", { name: "Create category" }).click();

    await expect(page.getByText(`${categoryName} created.`)).toBeVisible();
    await expect(page.getByRole("heading", { name: "Create a category" })).toHaveCount(0);
    const createdRow = categoriesSection
      .locator("ul > li")
      .filter({ hasText: categoryName });
    await expect(createdRow).toHaveCount(1);
    await expect(createdRow).toContainText(
      `/${categorySlug} · icon: basket · sort order 99`,
    );
    await expect(createdRow).toContainText("E2E temporary pantry category.");
    await expect(createdRow).toContainText("0 products");

    // --- Edit the category --------------------------------------------------
    await createdRow.getByRole("button", { name: `Edit ${categoryName}` }).click();
    await expect(page.getByRole("heading", { name: categoryName })).toBeVisible();
    await page.locator("#admin-category-name").fill(updatedName);
    await page.getByRole("button", { name: "Save changes" }).click();

    await expect(page.getByText(`${updatedName} updated.`)).toBeVisible();
    const updatedRow = categoriesSection
      .locator("ul > li")
      .filter({ hasText: updatedName });
    await expect(updatedRow).toHaveCount(1);
    await expect(updatedRow).toContainText(`/${categorySlug}`);

    // --- Delete the unused category ----------------------------------------
    await updatedRow.getByRole("button", { name: `Delete ${updatedName}` }).click();
    const confirmDelete = page.getByRole("group", {
      name: `Confirm deletion for ${updatedName}`,
    });
    await confirmDelete.getByRole("button", { name: "Confirm delete" }).click();
    await expect(page.getByText(`${updatedName} deleted.`)).toBeVisible();
    await expect(updatedRow).toHaveCount(0);

    // --- A category with products cannot be deleted -------------------------
    const seededRow = categoriesSection
      .locator("ul > li")
      .filter({ hasText: "Fresh Vegetables" });
    await expect(seededRow).toHaveCount(1);
    await seededRow.getByRole("button", { name: "Delete Fresh Vegetables" }).click();
    const conflictConfirm = page.getByRole("group", {
      name: "Confirm deletion for Fresh Vegetables",
    });
    await conflictConfirm.getByRole("button", { name: "Confirm delete" }).click();
    await expect(
      page.getByText(
        "This category still has products. Move or remove them before deleting the category.",
      ),
    ).toBeVisible();
    await expect(seededRow).toHaveCount(1);
    await conflictConfirm.getByRole("button", { name: "Cancel" }).click();
    await expect(conflictConfirm).toHaveCount(0);

    await expectNoHorizontalOverflow(page);
    await expectNoSeriousAxeViolations(page, "admin categories");
    expect(errors).toEqual([]);
  });

  test("shows the transaction ledger with search and status/method filters", async ({
    page,
  }) => {
    const errors = collectPageErrors(page);
    const suffix = uniqueSuffix();
    const customerEmail = `e2e.admin.ledger.${suffix}@example.com`;
    const api = await playwrightRequest.newContext({ baseURL: E2E_BASE_URL });

    try {
      // Place a real cash-on-delivery order so the ledger has an entry.
      const register = await api.post("/api/auth/register", {
        data: { name: "E2E Ledger Shopper", email: customerEmail, password: "Password1" },
      });
      expect(register.status(), await register.text()).toBe(201);

      const productResponse = await api.get("/api/products/fresh-tomatoes");
      expect(productResponse.status(), await productResponse.text()).toBe(200);
      const productBody = (await productResponse.json()) as {
        data: { product: { id: string } };
      };
      const productId = productBody.data.product.id;

      const cartResponse = await api.post("/api/cart/items", {
        data: { productId, quantity: 1 },
      });
      expect(cartResponse.status(), await cartResponse.text()).toBe(200);

      const orderResponse = await api.post("/api/orders", {
        data: {
          mode: "place",
          paymentMethod: "cod",
          deliveryAddress: {
            name: "E2E Ledger Shopper",
            phone: "+8801711000101",
            address: "House 12, Road 5, Dhanmondi",
            city: "Dhaka",
            note: "E2E admin ledger",
          },
        },
      });
      expect(orderResponse.status(), await orderResponse.text()).toBe(201);
      const orderBody = (await orderResponse.json()) as {
        data: { orders: Array<{ orderNumber: string }> };
      };
      const orderNumber = orderBody.data.orders[0]?.orderNumber;
      expect(orderNumber).toBeTruthy();
      if (!orderNumber) throw new Error("Order placement did not return an order number.");

      await signInAsAdmin(page);
      await page.goto("/admin/transactions");
      await expect(page.getByRole("heading", { level: 1 })).toHaveText("Transactions");
      await expect(
        page.getByRole("navigation", { name: "Admin workspace" }).getByRole("link", {
          name: "Transactions",
          exact: true,
        }),
      ).toHaveAttribute("aria-current", "page");

      const ledger = page.locator('section[aria-labelledby="admin-transactions-heading"]');
      await expect(ledger.getByRole("heading", { level: 2 })).toHaveText("Transaction ledger");
      await expect(ledger.getByRole("status")).toHaveText(/[1-9]\d* transactions? found/);

      // --- Search for the new order's ledger entry ---------------------------
      await page.locator("#admin-transaction-search").fill(orderNumber);
      await ledger.getByRole("button", { name: "Search", exact: true }).click();
      await expect(ledger.getByRole("status")).toHaveText("1 transaction found");

      const row = ledger.locator("ul > li").filter({ hasText: orderNumber });
      await expect(row).toHaveCount(1);
      await expect(row).toContainText("Initiated");
      await expect(row).toContainText("Cash on delivery");
      await expect(row).toContainText("E2E Ledger Shopper");
      await expect(row).toContainText(customerEmail);
      await expect(row).toContainText(`Orders: ${orderNumber}`);

      // --- Status and method filters narrow then empty the ledger ------------
      await page.locator("#admin-transaction-status").selectOption("initiated");
      await page.locator("#admin-transaction-method").selectOption("cod");
      await expect(ledger.getByRole("status")).toHaveText("1 transaction found");
      await expect(row).toHaveCount(1);

      await page.locator("#admin-transaction-status").selectOption("refunded");
      await expect(ledger.getByRole("status")).toHaveText("0 transactions found");
      await expect(
        ledger.getByText("No transactions match these filters."),
      ).toBeVisible();

      await ledger.getByRole("button", { name: "Clear filters" }).first().click();
      await expect(ledger.getByRole("status")).toHaveText(/[1-9]\d* transactions? found/);
      await expect(
        ledger.locator("ul > li").filter({ hasText: orderNumber }),
      ).toHaveCount(1);

      await expectNoHorizontalOverflow(page);
      await expectNoSeriousAxeViolations(page, "admin transactions");
      expect(errors).toEqual([]);
    } finally {
      await api.dispose();
    }
  });

  test("shows the administrator profile route and account summary", async ({ page }) => {
    const errors = collectPageErrors(page);

    await signInAsAdmin(page);
    await page.goto("/admin/profile");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Admin profile");
    await expect(
      page.getByRole("navigation", { name: "Admin workspace" }).getByRole("link", {
        name: "Profile",
        exact: true,
      }),
    ).toHaveAttribute("aria-current", "page");

    const summary = page.locator("aside");
    await expect(summary.getByText("E2E Administrator")).toBeVisible();
    await expect(summary.getByText(ADMIN_EMAIL)).toBeVisible();
    await expect(summary.getByText("Administrator", { exact: true })).toBeVisible();
    await expect(summary.getByText("Email & password")).toBeVisible();
    await expect(
      summary.getByText(/Administrator access is provisioned on the server/),
    ).toBeVisible();

    await expect(page.getByRole("heading", { level: 2, name: "Profile details" })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: "Password" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Delivery addresses" })).toHaveCount(0);
    await expect(page.locator("#profile-name")).toHaveValue("E2E Administrator");

    await expectNoHorizontalOverflow(page);
    await expectNoSeriousAxeViolations(page, "admin profile");
    expect(errors).toEqual([]);
  });
});
