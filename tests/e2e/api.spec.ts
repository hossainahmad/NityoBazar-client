import { expect, test } from "@playwright/test";

test.describe("Next.js → Express API proxy", () => {
  test("GET /api/health on the site origin is served by the Express API", async ({ request }) => {
    const response = await request.get("/api/health");
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("application/json");

    const body = await response.json();
    expect(body).toMatchObject({
      success: true,
      data: { status: "ok", service: "nityobazar-api" },
    });
    expect(typeof body.data.timestamp).toBe("string");
    expect(Number.isNaN(Date.parse(body.data.timestamp))).toBe(false);
    expect(typeof body.data.uptimeSeconds).toBe("number");
  });

  test("unknown API routes return the JSON error envelope, not an HTML page", async ({
    request,
  }) => {
    const response = await request.get("/api/does-not-exist");
    expect(response.status()).toBe(404);
    expect(response.headers()["content-type"]).toContain("application/json");

    const body = await response.json();
    expect(body).toMatchObject({
      success: false,
      error: { code: "ROUTE_NOT_FOUND" },
    });
    expect(body.error.message).toContain("GET /api/does-not-exist");
  });
});
