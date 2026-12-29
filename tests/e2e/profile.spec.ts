import { Buffer } from "node:buffer";

import { expect, test } from "@playwright/test";

import {
  collectPageErrors,
  expectNoHorizontalOverflow,
  expectNoSeriousAxeViolations,
  readDefinitionList,
  registerCustomer,
} from "./helpers";

// Smallest valid PNG (1x1 transparent pixel): the server checks the image
// signature before reporting the missing Cloudinary configuration.
const ONE_PIXEL_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
  "base64",
);

test.describe("Profile and settings", () => {
  test("a customer updates profile details, sees upload unconfigured, and changes the password", async ({
    page,
    isMobile,
  }) => {
    const errors = collectPageErrors(page, {
      ignoredFailedRequests: [
        { path: "/api/uploads/image", status: 503 },
        { path: "/api/users/me/password", status: 400 },
        { path: "/api/auth/login", status: 401 },
      ],
    });
    const { email } = await registerCustomer(page, "e2e.profile.details");

    await page.goto("/dashboard/profile");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Profile & settings");

    const detailsSection = page.locator('section[aria-labelledby="profile-details-heading"]');
    await expect(detailsSection.getByRole("heading", { level: 2 })).toHaveText("Profile details");
    await expect(page.locator("#profile-name")).toHaveValue("E2E Shopper");
    await expect(page.locator("#profile-phone")).toHaveValue("");

    const summaryAside = page
      .locator("aside")
      .filter({ has: page.locator("dt", { hasText: "Member since" }) });
    await expect(summaryAside).toContainText("E2E Shopper");
    await expect(summaryAside).toContainText("Customer");
    await expect(summaryAside).toContainText("Email & password");
    expect(await readDefinitionList(summaryAside.locator("dl"))).toMatchObject({
      Phone: "Not added",
      "Saved addresses": "0",
    });

    // --- Profile details ----------------------------------------------------
    await page.locator("#profile-name").fill("Ayesha Rahman");
    await page.locator("#profile-phone").fill("+8801711000201");
    await detailsSection.getByRole("button", { name: "Save changes" }).click();

    await expect(
      detailsSection.getByText("Profile updated.", { exact: true }),
    ).toBeVisible();
    await expect(summaryAside).toContainText("Ayesha Rahman");
    expect(await readDefinitionList(summaryAside.locator("dl"))).toMatchObject({
      Phone: "+8801711000201",
    });

    // The header account trigger reflects the updated name immediately.
    if (isMobile) {
      await page.getByRole("button", { name: "Open navigation menu" }).click();
      const dialog = page.getByRole("dialog", { name: "NityoBazar navigation menu" });
      await expect(dialog).toBeVisible();
      await expect(dialog.getByText("Ayesha Rahman", { exact: true })).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(dialog).toHaveCount(0);
    } else {
      await expect(
        page.getByRole("button", { name: "AR Ayesha Rahman, open account menu" }),
      ).toBeVisible();
    }

    // Changes persist across a full reload.
    await page.reload();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Profile & settings");
    await expect(page.locator("#profile-name")).toHaveValue("Ayesha Rahman");
    await expect(page.locator("#profile-phone")).toHaveValue("+8801711000201");
    await expect(summaryAside).toContainText("Ayesha Rahman");
    expect(await readDefinitionList(summaryAside.locator("dl"))).toMatchObject({
      Phone: "+8801711000201",
    });

    // --- Profile photo upload (Cloudinary not configured) -------------------
    await page.locator("#profile-photo-upload").setInputFiles({
      name: "avatar.png",
      mimeType: "image/png",
      buffer: ONE_PIXEL_PNG,
    });
    await expect(
      detailsSection.getByText(
        "Image uploads aren't configured on this server yet. Paste a photo URL instead.",
      ),
    ).toBeVisible();
    await expect(page.locator("#profile-photo-url")).toHaveValue("");

    await expectNoHorizontalOverflow(page);
    await expectNoSeriousAxeViolations(page, "profile page");

    // --- Password change ----------------------------------------------------
    const passwordSection = page.locator('section[aria-labelledby="profile-password-heading"]');
    await expect(passwordSection.getByRole("heading", { level: 2 })).toHaveText("Password");
    await page.locator("#profile-current-password").fill("WrongPass1");
    await page.locator("#profile-new-password").fill("NewPassword1");
    await page.locator("#profile-confirm-password").fill("NewPassword1");
    await passwordSection.getByRole("button", { name: "Change password" }).click();

    await expect(
      passwordSection.getByText("Your current password is incorrect."),
    ).toBeVisible();
    await expect(page).toHaveURL(/\/dashboard\/profile$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Profile & settings");

    // With the correct current password the server revokes every session.
    await page.locator("#profile-current-password").fill("Password1");
    await passwordSection.getByRole("button", { name: "Change password" }).click();

    await expect(page).toHaveURL(/\/login\?notice=password-changed$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Log in to NityoBazar");
    await expect(page.getByText("Password updated. Sign in with your new password.")).toBeVisible();

    const cookiesAfterChange = await page.context().cookies();
    expect(
      cookiesAfterChange.filter(
        (cookie) => cookie.name === "nb_access_token" || cookie.name === "nb_refresh_token",
      ),
    ).toEqual([]);

    // The old password no longer works.
    await page.locator("#login-email").fill(email);
    await page.locator("#login-password").fill("Password1");
    await page.getByRole("button", { name: "Log in", exact: true }).click();
    await expect(
      page
        .getByRole("alert")
        .filter({ hasText: "The email or password you entered is incorrect." }),
    ).toBeVisible();
    await expect(page).toHaveURL(/\/login\?notice=password-changed$/);

    // The new password signs the customer back in.
    await page.locator("#login-password").fill("NewPassword1");
    await page.getByRole("button", { name: "Log in", exact: true }).click();
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Welcome back, Ayesha");

    expect(errors).toEqual([]);
  });

  test("a customer adds, edits, defaults and removes saved delivery addresses", async ({
    page,
  }) => {
    const errors = collectPageErrors(page);
    await registerCustomer(page, "e2e.profile.addresses");

    await page.goto("/dashboard/profile");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Profile & settings");

    const addressesSection = page.locator(
      'section[aria-labelledby="profile-addresses-heading"]',
    );
    const summaryAside = page
      .locator("aside")
      .filter({ has: page.locator("dt", { hasText: "Member since" }) });

    await expect(addressesSection.getByRole("heading", { level: 2 })).toHaveText(
      "Delivery addresses",
    );
    await expect(addressesSection.getByText("0 of 5", { exact: true })).toBeVisible();
    await expect(addressesSection.getByText("No saved addresses yet.")).toBeVisible();
    expect(await readDefinitionList(summaryAside.locator("dl"))).toMatchObject({
      "Saved addresses": "0",
    });

    // --- Add the first address (auto-default, pre-filled from the profile) --
    await addressesSection.getByRole("button", { name: "Add your first address" }).click();
    await expect(
      addressesSection.getByRole("heading", { level: 3, name: "Add a delivery address" }),
    ).toBeVisible();
    await expect(page.locator("#address-label")).toHaveValue("Home");
    await expect(page.locator("#address-recipient")).toHaveValue("E2E Shopper");
    await expect(page.locator("#address-phone")).toHaveValue("");
    await expect(page.locator("#address-city")).toHaveValue("Dhaka");
    await expect(
      addressesSection.getByRole("checkbox", { name: /Set as default address/ }),
    ).toBeChecked();

    await page.locator("#address-phone").fill("+8801711000301");
    await page.locator("#address-street").fill("House 12, Road 5, Dhanmondi");
    await page.locator("#address-area").fill("Dhanmondi");
    await page.locator("#address-postcode").fill("1209");
    await expectNoHorizontalOverflow(page);
    await addressesSection
      .locator("form")
      .getByRole("button", { name: "Add address" })
      .click();

    await expect(page.getByText("Delivery address added.")).toBeVisible();
    await expect(addressesSection.getByText("1 of 5", { exact: true })).toBeVisible();
    await expect(addressesSection.locator("form")).toHaveCount(0);

    const homeRow = addressesSection.locator("ul > li").filter({ hasText: "Home" });
    await expect(homeRow).toHaveCount(1);
    await expect(homeRow.getByText("Default", { exact: true })).toBeVisible();
    await expect(homeRow).toContainText("E2E Shopper · +8801711000301");
    await expect(homeRow).toContainText(
      "House 12, Road 5, Dhanmondi, Dhanmondi, Dhaka 1209",
    );
    await expect(homeRow.getByRole("button", { name: "Set as default" })).toHaveCount(0);
    expect(await readDefinitionList(summaryAside.locator("dl"))).toMatchObject({
      "Saved addresses": "1",
    });

    // --- Add a second address (not default by default) ----------------------
    await addressesSection.getByRole("button", { name: "Add address" }).click();
    await expect(
      addressesSection.getByRole("heading", { level: 3, name: "Add a delivery address" }),
    ).toBeVisible();
    await expect(page.locator("#address-label")).toHaveValue("Home");
    await expect(
      addressesSection.getByRole("checkbox", { name: /Set as default address/ }),
    ).not.toBeChecked();

    await page.locator("#address-label").fill("Office");
    await page.locator("#address-recipient").fill("Ayesha Office");
    await page.locator("#address-phone").fill("+8801711000302");
    await page.locator("#address-street").fill("Level 4, Gulshan Avenue");
    await page.locator("#address-area").fill("Gulshan 2");
    await page.locator("#address-postcode").fill("1212");
    await addressesSection
      .locator("form")
      .getByRole("button", { name: "Add address" })
      .click();

    await expect(addressesSection.getByText("2 of 5", { exact: true })).toBeVisible();
    await expect(addressesSection.locator("ul > li")).toHaveCount(2);

    const officeRow = addressesSection.locator("ul > li").filter({ hasText: "Office" });
    await expect(officeRow).toHaveCount(1);
    await expect(officeRow.getByText("Default", { exact: true })).toHaveCount(0);
    await expect(officeRow).toContainText("Ayesha Office · +8801711000302");
    await expect(officeRow).toContainText("Level 4, Gulshan Avenue, Gulshan 2, Dhaka 1212");
    await expect(homeRow.getByText("Default", { exact: true })).toBeVisible();

    // --- Promote the second address to default ------------------------------
    await officeRow.getByRole("button", { name: "Set as default" }).click();
    await expect(page.getByText("Default address updated.")).toBeVisible();
    await expect(officeRow.getByText("Default", { exact: true })).toBeVisible();
    await expect(officeRow.getByRole("button", { name: "Set as default" })).toHaveCount(0);
    await expect(homeRow.getByText("Default", { exact: true })).toHaveCount(0);
    await expect(homeRow.getByRole("button", { name: "Set as default" })).toBeVisible();
    expect(await readDefinitionList(summaryAside.locator("dl"))).toMatchObject({
      "Saved addresses": "2",
    });

    // --- Edit the first address ---------------------------------------------
    await homeRow.getByRole("button", { name: "Edit Home address" }).click();
    await expect(
      addressesSection.getByRole("heading", { level: 3, name: "Edit delivery address" }),
    ).toBeVisible();
    await expect(page.locator("#address-label")).toHaveValue("Home");
    await expect(page.locator("#address-street")).toHaveValue(
      "House 12, Road 5, Dhanmondi",
    );
    await page.locator("#address-street").fill("House 99, Road 12, Dhanmondi");
    await addressesSection
      .locator("form")
      .getByRole("button", { name: "Save address" })
      .click();

    await expect(page.getByText("Delivery address updated.")).toBeVisible();
    await expect(addressesSection.locator("form")).toHaveCount(0);
    await expect(homeRow).toContainText(
      "House 99, Road 12, Dhanmondi, Dhanmondi, Dhaka 1209",
    );
    await expect(homeRow.getByRole("button", { name: "Set as default" })).toBeVisible();

    // --- Remove the default Office address (confirm, cancel, then confirm) --
    await officeRow.getByRole("button", { name: "Remove Office address" }).click();
    await expect(officeRow.getByText("Remove the Office address?")).toBeVisible();
    await officeRow.getByRole("button", { name: "Keep address" }).click();
    await expect(officeRow.getByText("Remove the Office address?")).toHaveCount(0);
    await expect(addressesSection.locator("ul > li")).toHaveCount(2);

    await officeRow.getByRole("button", { name: "Remove Office address" }).click();
    await officeRow.getByRole("button", { name: "Yes, remove address" }).click();

    await expect(page.getByText("Delivery address removed.")).toBeVisible();
    await expect(addressesSection.getByText("1 of 5", { exact: true })).toBeVisible();
    await expect(addressesSection.locator("ul > li")).toHaveCount(1);
    await expect(officeRow).toHaveCount(0);
    // The remaining address is automatically promoted to default.
    await expect(homeRow.getByText("Default", { exact: true })).toBeVisible();
    await expect(addressesSection.getByRole("button", { name: "Set as default" })).toHaveCount(0);
    expect(await readDefinitionList(summaryAside.locator("dl"))).toMatchObject({
      "Saved addresses": "1",
    });

    // --- Everything persists across a reload --------------------------------
    await page.reload();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Profile & settings");
    await expect(addressesSection.getByText("1 of 5", { exact: true })).toBeVisible();
    await expect(addressesSection.locator("ul > li")).toHaveCount(1);
    await expect(homeRow).toContainText(
      "House 99, Road 12, Dhanmondi, Dhanmondi, Dhaka 1209",
    );
    await expect(homeRow.getByText("Default", { exact: true })).toBeVisible();
    await expect(addressesSection.getByText("Office", { exact: true })).toHaveCount(0);
    expect(await readDefinitionList(summaryAside.locator("dl"))).toMatchObject({
      "Saved addresses": "1",
    });

    await expectNoHorizontalOverflow(page);
    await expectNoSeriousAxeViolations(page, "profile addresses");
    expect(errors).toEqual([]);
  });
});
