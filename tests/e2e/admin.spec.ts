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

test.describe("Admin workspace", () => {
  test("guards /admin, shows role notices and signs administrators in", async ({
    page,
    isMobile,
  }) => {
    const errors = collectPageErrors(page);

    // --- Guests are sent to login with the intended path preserved ----------
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/login\?/);
    expect(new URL(page.url()).pathname).toBe("/login");
    expect(new URL(page.url()).searchParams.get("next")).toBe("/admin");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Log in to NityoBazar");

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
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Manager approvals & access",
    );
    const accounts = page.locator('section[aria-labelledby="manager-accounts-heading"]');
    await expect(accounts.getByRole("heading", { level: 2 })).toHaveText(
      "Store manager accounts",
    );
    await expect(accounts.getByText("manager.e2e@nityobazar.test", { exact: true })).toBeVisible();
    await expect(accounts.getByText("E2E Store Manager", { exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: "My profile" }).first()).toHaveAttribute(
      "href",
      "/dashboard/profile",
    );
    await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute(
      "content",
      /noindex/,
    );

    // --- Account navigation points administrators at /admin -----------------
    if (isMobile) {
      await page.getByRole("button", { name: "Open navigation menu" }).click();
      const dialog = page.getByRole("dialog", { name: "NityoBazar navigation menu" });
      await expect(dialog).toBeVisible();
      await expect(dialog.getByRole("link", { name: "My profile" })).toHaveAttribute(
        "href",
        "/dashboard/profile",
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
        "/dashboard/profile",
      );
      await page.keyboard.press("Escape");
      await expect(menu).toHaveCount(0);
    }

    await expectNoHorizontalOverflow(page);
    await expectNoSeriousAxeViolations(page, "admin workspace");
    expect(errors).toEqual([]);
  });

  test("approves, deactivates and reactivates a manager application", async ({ page }) => {
    const errors = collectPageErrors(page);
    const suffix = `${Date.now().toString(36)}${Math.floor(Math.random() * 1000)}`;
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
      await page.goto("/admin");
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(
        "Manager approvals & access",
      );

      const accounts = page.locator('section[aria-labelledby="manager-accounts-heading"]');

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
      await expectNoSeriousAxeViolations(page, "admin workspace filtered");
      expect(errors).toEqual([]);
    } finally {
      await api.dispose();
    }
  });
});
