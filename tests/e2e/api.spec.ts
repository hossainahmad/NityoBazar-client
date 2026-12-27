import { expect, test } from "@playwright/test";

test.describe("Next.js → Express API proxy", () => {
  test("GET /api/health on the site origin is served by the Express API with database readiness", async ({
    request,
  }) => {
    const response = await request.get("/api/health");
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("application/json");

    const body = await response.json();
    expect(body).toMatchObject({
      success: true,
      data: { status: "ok", service: "nityobazar-api", database: "connected" },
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

  test("unconfigured integrations fail explicitly through the proxy instead of faking success", async ({
    request,
  }) => {
    const google = await request.get("/api/auth/google", { maxRedirects: 0 });
    expect(google.status()).toBe(503);
    expect(await google.json()).toEqual({
      success: false,
      error: {
        code: "GOOGLE_OAUTH_NOT_CONFIGURED",
        message: "Google sign-in is not configured on this server.",
      },
    });
  });

  test("auth lifecycle (register → me → refresh → logout → login) works end-to-end through the site origin", async ({
    request,
  }) => {
    // Unique per attempt so a retry against a reused server never collides on email.
    const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const email = `e2e.${suffix}@example.com`;
    const password = "Password1";

    // --- Register: creates an active customer, opens a session, sets httpOnly cookies.
    const register = await request.post("/api/auth/register", {
      data: { name: "E2E Customer", email, password },
    });
    expect(register.status()).toBe(201);
    expect(register.headers()["content-type"]).toContain("application/json");

    const registerCookies = register.headers()["set-cookie"] ?? "";
    expect(registerCookies).toContain("nb_access_token=");
    expect(registerCookies).toContain("nb_refresh_token=");
    expect(registerCookies).toContain("HttpOnly");
    expect(registerCookies).toContain("SameSite=Lax");
    // E2E runs over plain HTTP localhost, so cookies must not carry the Secure flag.
    expect(registerCookies).not.toMatch(/;\s*Secure/i);

    const registered = await register.json();
    expect(registered).toEqual({
      success: true,
      data: {
        user: {
          id: expect.any(String),
          name: "E2E Customer",
          email,
          role: "customer",
          status: "active",
          provider: "local",
          photoUrl: null,
          phone: null,
          createdAt: expect.any(String),
        },
        requiresApproval: false,
      },
    });
    expect(JSON.stringify(registered)).not.toContain("passwordHash");
    expect(JSON.stringify(registered)).not.toContain(password);

    // The site origin now holds both cookies, scoped to their paths.
    const { cookies } = await request.storageState();
    const accessCookie = cookies.find((cookie) => cookie.name === "nb_access_token");
    const refreshCookie = cookies.find((cookie) => cookie.name === "nb_refresh_token");
    expect(accessCookie).toMatchObject({ httpOnly: true, secure: false, path: "/", sameSite: "Lax" });
    expect(refreshCookie).toMatchObject({
      httpOnly: true,
      secure: false,
      path: "/api/auth",
      sameSite: "Lax",
    });
    expect(accessCookie?.domain).toContain("localhost");
    expect(refreshCookie?.domain).toContain("localhost");

    // --- Me: the proxied cookie authenticates against the Express API.
    const me = await request.get("/api/auth/me");
    expect(me.status()).toBe(200);
    const meBody = await me.json();
    expect(meBody).toMatchObject({
      success: true,
      data: { user: { id: registered.data.user.id, email, role: "customer", status: "active" } },
    });
    expect(JSON.stringify(meBody)).not.toContain("passwordHash");

    // --- Refresh: rotates the refresh token and issues fresh cookies.
    const refreshed = await request.post("/api/auth/refresh");
    expect(refreshed.status()).toBe(200);
    const refreshCookies = refreshed.headers()["set-cookie"] ?? "";
    expect(refreshCookies).toContain("nb_access_token=");
    expect(refreshCookies).toContain("nb_refresh_token=");
    expect((await refreshed.json()).data.user.email).toBe(email);
    expect((await request.get("/api/auth/me")).status()).toBe(200);

    // --- Logout: revokes the session, clears cookies and is idempotent.
    const logout = await request.post("/api/auth/logout");
    expect(logout.status()).toBe(200);
    expect(await logout.json()).toEqual({ success: true, data: { loggedOut: true } });
    const clearedCookies = logout.headers()["set-cookie"] ?? "";
    expect(clearedCookies).toContain("nb_access_token=;");
    expect(clearedCookies).toContain("nb_refresh_token=;");

    const afterLogout = await request.get("/api/auth/me");
    expect(afterLogout.status()).toBe(401);
    expect((await afterLogout.json()).error.code).toBe("UNAUTHENTICATED");
    const secondLogout = await request.post("/api/auth/logout");
    expect(secondLogout.status()).toBe(200);
    expect(await secondLogout.json()).toEqual({ success: true, data: { loggedOut: true } });

    // --- Login: wrong password is rejected, correct password restores the session.
    const wrongLogin = await request.post("/api/auth/login", {
      data: { email, password: "WrongPass1" },
    });
    expect(wrongLogin.status()).toBe(401);
    expect((await wrongLogin.json()).error.code).toBe("INVALID_CREDENTIALS");

    const login = await request.post("/api/auth/login", { data: { email, password } });
    expect(login.status()).toBe(200);
    expect((await login.json()).data.user).toMatchObject({ email, role: "customer" });
    expect(login.headers()["set-cookie"]).toContain("HttpOnly");

    const meAfterLogin = await request.get("/api/auth/me");
    expect(meAfterLogin.status()).toBe(200);
    expect((await meAfterLogin.json()).data.user.email).toBe(email);
  });
});
