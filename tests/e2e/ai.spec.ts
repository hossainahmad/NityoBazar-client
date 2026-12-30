import { expect, test } from "@playwright/test";

import {
  collectPageErrors,
  E2E_BASE_URL,
  expectNoHorizontalOverflow,
  expectNoSeriousAxeViolations,
  registerCustomer,
} from "./helpers";

test.describe("Nityo shopping assistant", () => {
  test("shows the floating launcher and a sign-in CTA to guests", async ({
    page,
    isMobile,
  }) => {
    const errors = collectPageErrors(page);

    await page.goto("/");
    const launcher = page.getByRole("button", { name: "Ask Nityo, open shopping assistant" });
    await expect(launcher).toBeVisible();
    await expect(launcher).toContainText("Ask Nityo");
    await launcher.click();

    const dialog = page.getByRole("dialog", { name: "Nityo shopping assistant" });
    await expect(dialog).toBeVisible();
    await expect(
      dialog.getByRole("heading", { name: "Sign in to chat with Nityo" }),
    ).toBeVisible();
    await expect(dialog.getByRole("link", { name: "Sign in to chat" })).toHaveAttribute(
      "href",
      "/login?next=%2F",
    );
    await expect(dialog.getByLabel("Message the shopping assistant")).toHaveCount(0);

    await expectNoHorizontalOverflow(page);
    await expectNoSeriousAxeViolations(page, "shopping assistant guest", {
      include: '[role="dialog"]',
    });

    await dialog.getByRole("button", { name: "Close shopping assistant" }).click();
    await expect(dialog).toHaveCount(0);

    // The sign-in CTA returns shoppers to the page they asked from.
    await page.goto("/shop");
    await launcher.click();
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("link", { name: "Sign in to chat" })).toHaveAttribute(
      "href",
      "/login?next=%2Fshop",
    );
    if (isMobile) {
      // Mobile panel fills the viewport rather than floating as a small card.
      const box = await dialog.boundingBox();
      const viewport = page.viewportSize();
      expect(box?.width).toBe(viewport?.width);
      expect(box?.height).toBe(viewport?.height);
    }
    await dialog.getByRole("button", { name: "Close shopping assistant" }).click();
    await expect(dialog).toHaveCount(0);

    expect(errors).toEqual([]);
  });

  test("authenticated shoppers see the explicit not-configured state when Gemini is unset", async ({
    page,
  }) => {
    const errors = collectPageErrors(page, {
      ignoredFailedRequests: [{ path: "/api/ai/chat", status: 503 }],
    });

    await registerCustomer(page, "e2e.ai.chat");
    await page.goto("/shop");

    // --- The API stays honest about the missing Gemini configuration --------
    const conversationsResponse = await page.request.get(
      new URL("/api/ai/conversations", E2E_BASE_URL).toString(),
    );
    expect(conversationsResponse.status(), await conversationsResponse.text()).toBe(200);
    const conversationsBody = (await conversationsResponse.json()) as {
      data: {
        conversations: unknown[];
        usage: { used: number; limit: number; remaining: number };
      };
    };
    expect(conversationsBody.data.conversations).toEqual([]);
    expect(conversationsBody.data.usage.used).toBe(0);
    expect(conversationsBody.data.usage.limit - conversationsBody.data.usage.remaining).toBe(0);

    const chatResponse = await page.request.post(
      new URL("/api/ai/chat", E2E_BASE_URL).toString(),
      { data: { message: "Show me fresh vegetables" } },
    );
    expect(chatResponse.status(), await chatResponse.text()).toBe(503);
    const chatBody = (await chatResponse.json()) as { error: { code: string } };
    expect(chatBody.error.code).toBe("AI_NOT_CONFIGURED");

    // --- The UI shows the same explicit error instead of faking an answer ---
    const launcher = page.getByRole("button", { name: "Ask Nityo, open shopping assistant" });
    await launcher.click();
    const dialog = page.getByRole("dialog", { name: "Nityo shopping assistant" });
    await expect(dialog).toBeVisible();

    const log = dialog.getByRole("log", { name: "Shopping assistant conversation" });
    await expect(log.getByRole("heading", { name: /Ask about products, prices/ })).toBeVisible();
    await expect(dialog.getByText(/of \d+ messages left today/)).toBeVisible();

    const composer = dialog.getByLabel("Message the shopping assistant");
    await expect(composer).toBeEnabled();
    await composer.fill("Show me fresh vegetables");
    await dialog.getByRole("button", { name: "Send message" }).click();

    await expect(dialog.getByRole("alert")).toContainText(
      "The shopping assistant isn't configured on this server yet. Add GEMINI_API_KEY on the server to enable it.",
    );
    // The failed message is restored so the shopper can retry after setup.
    await expect(composer).toHaveValue("Show me fresh vegetables");
    await expect(
      dialog.getByRole("status", { name: "Shopping assistant is thinking" }),
    ).toHaveCount(0);
    await expect(
      log.getByText("Show me fresh vegetables", { exact: true }),
    ).toHaveCount(0);

    await expectNoHorizontalOverflow(page);
    await expectNoSeriousAxeViolations(page, "shopping assistant configured-error", {
      include: '[role="dialog"]',
    });

    await dialog.getByRole("button", { name: "Close shopping assistant" }).click();
    await expect(dialog).toHaveCount(0);
    expect(errors).toEqual([]);
  });
});
