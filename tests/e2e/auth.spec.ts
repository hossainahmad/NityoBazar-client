import { expect, test } from "@playwright/test";

import {
  collectPageErrors,
  expectNoHorizontalOverflow,
  expectNoSeriousAxeViolations,
} from "./helpers";

function uniqueEmail(prefix: string): string {
  return `${prefix}.${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
}

test.describe("Authentication", () => {
  test("customers can register, sign out and return to a protected route after login", async ({
    page,
    isMobile,
  }) => {
    const errors = collectPageErrors(page);
    const email = uniqueEmail("e2e.ui.customer");

    await page.goto("/register");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Create your account");
    await expect(page.getByText("Join NityoBazar", { exact: true })).toBeVisible();

    await page.locator("#register-name").fill("Ayesha Rahman");
    await page.locator("#register-email").fill(email);
    await page.locator("#register-password").fill("Password1");
    await page.locator("#register-confirm-password").fill("Password1");
    await expect(page.getByRole("radio", { name: /I want to shop/ })).toBeChecked();
    await page.getByRole("button", { name: "Create account" }).click();

    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Welcome back, Ayesha");
    await expect(page.getByText("No orders yet.")).toBeVisible();

    if (isMobile) {
      await page.getByRole("button", { name: "Open navigation menu" }).click();
      const dialog = page.getByRole("dialog", { name: "NityoBazar navigation menu" });
      await expect(dialog).toBeVisible();
      await expect(dialog.getByText("Ayesha Rahman", { exact: true })).toBeVisible();
      await dialog.getByRole("button", { name: "Log out" }).click();
    } else {
      await page
        .getByRole("button", { name: "AR Ayesha Rahman, open account menu" })
        .click();
      await page.getByRole("menuitem", { name: "Log out" }).click();
    }
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByText("You have been signed out.")).toBeVisible();

    // The protected cart route sends the guest to login and preserves the intent.
    await page.goto("/cart");
    await expect(page).toHaveURL(/\/login\?next=%2Fcart$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Log in to NityoBazar");

    await page.locator("#login-email").fill(email);
    await page.locator("#login-password").fill("Password1");
    await page.getByRole("button", { name: "Log in", exact: true }).click();

    await expect(page).toHaveURL(/\/cart$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("My cart");
    await expect(
      page.getByRole("heading", {
        level: 2,
        name: "Your basket is waiting for its first item.",
      }),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: "Start shopping" })).toHaveAttribute("href", "/shop");

    await expectNoHorizontalOverflow(page);
    await expectNoSeriousAxeViolations(page, "cart after login");
    expect(errors).toEqual([]);
  });

  test("store manager applications stay pending and cannot sign in before approval", async ({
    page,
  }) => {
    const errors = collectPageErrors(page, {
      ignoredFailedRequests: [{ path: "/api/auth/login", status: 403 }],
    });
    const email = uniqueEmail("e2e.ui.manager");

    await page.goto("/register");
    await page.locator("#register-name").fill("Karim Manager");
    await page.locator("#register-email").fill(email);
    await page.locator("#register-password").fill("Password1");
    await page.locator("#register-confirm-password").fill("Password1");
    await page.getByRole("radio", { name: /I manage a store/ }).check();
    await expect(
      page.getByText("Manager accounts stay pending until an administrator activates them."),
    ).toBeVisible();
    await page.getByRole("button", { name: "Create account" }).click();

    await expect(page).toHaveURL(/\/register$/);
    await expect(page.getByText("Application received", { exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Your store manager account is awaiting approval.",
    );
    const applicationAlert = page
      .getByRole("status")
      .filter({ hasText: "We saved your application" });
    await expect(applicationAlert).toBeVisible();
    await expect(applicationAlert).toContainText("Karim Manager");
    await expect(applicationAlert).toContainText(`(${email}) is registered as a store manager.`);

    // Manager applications never receive session cookies.
    const cookiesAfterRegister = await page.context().cookies();
    expect(
      cookiesAfterRegister.filter(
        (cookie) => cookie.name === "nb_access_token" || cookie.name === "nb_refresh_token",
      ),
    ).toEqual([]);

    await expectNoHorizontalOverflow(page);
    await expectNoSeriousAxeViolations(page, "manager application received");

    await page.getByRole("link", { name: "Go to login" }).click();
    await expect(page).toHaveURL(/\/login$/);
    await page.locator("#login-email").fill(email);
    await page.locator("#login-password").fill("Password1");
    await page.getByRole("button", { name: "Log in", exact: true }).click();

    await expect(
      page
        .getByRole("alert")
        .filter({ hasText: "Your store manager account is awaiting administrator approval." }),
    ).toContainText("You can sign in once it is activated.");
    await expect(page).toHaveURL(/\/login$/);
    const cookiesAfterRejectedLogin = await page.context().cookies();
    expect(
      cookiesAfterRejectedLogin.filter(
        (cookie) => cookie.name === "nb_access_token" || cookie.name === "nb_refresh_token",
      ),
    ).toEqual([]);
    expect(errors).toEqual([]);
  });

  test("forgot password explains the unconfigured email delivery instead of pretending to send", async ({
    page,
  }) => {
    const errors = collectPageErrors(page, {
      ignoredFailedRequests: [{ path: "/api/auth/forgot-password", status: 503 }],
    });

    await page.goto("/forgot-password");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Reset your password");
    await expect(page.getByText("Forgot password", { exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: "Back to login" })).toHaveAttribute("href", "/login");

    await page.locator("#forgot-email").fill("shopper@example.com");
    await page.getByRole("button", { name: "Send reset link" }).click();

    await expect(
      page
        .getByRole("alert")
        .filter({
          hasText:
            "Password reset email delivery isn't configured on this server yet. Please contact support.",
        }),
    ).toBeVisible();
    await expect(page).toHaveURL(/\/forgot-password$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Reset your password");

    await expectNoHorizontalOverflow(page);
    await expectNoSeriousAxeViolations(page, "forgot password");
    expect(errors).toEqual([]);
  });

  test("reset password handles missing and invalid tokens without offering a fake success", async ({
    page,
  }) => {
    const errors = collectPageErrors(page, {
      ignoredFailedRequests: [{ path: "/api/auth/reset-password", status: 400 }],
    });

    await page.goto("/reset-password");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "This reset link is invalid or has expired.",
    );
    await expect(page.getByText("The link is missing its reset token.")).toBeVisible();
    await expectNoHorizontalOverflow(page);
    await expectNoSeriousAxeViolations(page, "reset password missing token");

    await page.getByRole("link", { name: "Request a new reset link" }).click();
    await expect(page).toHaveURL(/\/forgot-password$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Reset your password");

    await page.goto("/reset-password?token=not-a-real-token");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Choose a new password");
    await page.locator("#reset-password").fill("NewPassword1");
    await page.locator("#reset-confirm-password").fill("NewPassword1");
    await page.getByRole("button", { name: "Reset password" }).click();

    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "This reset link is invalid or has expired.",
    );
    await expect(
      page.getByText(
        "We couldn't verify this reset token. It may have already been used or expired.",
      ),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: "Back to login" })).toHaveAttribute("href", "/login");
    await expectNoHorizontalOverflow(page);
    expect(errors).toEqual([]);
  });

  test("Google sign-in surfaces the unconfigured server state without leaving the page", async ({
    page,
  }) => {
    const errors = collectPageErrors(page, {
      ignoredFailedRequests: [{ path: "/api/auth/google", status: 503 }],
    });

    await page.goto("/login?error=google_cancelled");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Log in to NityoBazar");
    await expect(
      page.getByRole("alert").filter({ hasText: "Google sign-in was cancelled." }),
    ).toBeVisible();

    await page.goto("/login");
    await page.getByRole("button", { name: "Continue with Google" }).click();
    await expect(
      page
        .getByRole("status")
        .filter({ hasText: "Google sign-in isn't configured on this server yet." }),
    ).toBeVisible();
    await expect(page).toHaveURL(/\/login$/);

    await page.goto("/register");
    await page.getByRole("button", { name: "Sign up with Google" }).click();
    await expect(
      page
        .getByRole("status")
        .filter({ hasText: "Google sign-in isn't configured on this server yet." }),
    ).toBeVisible();
    await expect(page).toHaveURL(/\/register$/);

    expect(errors).toEqual([]);
  });
});
