import { afterEach, describe, expect, it, vi } from "vitest";

import {
  buildGoogleAuthPath,
  checkGoogleAuthConfigured,
  forgotPasswordRequest,
  loginRequest,
  registerRequest,
  resetPasswordRequest,
} from "@/features/auth/auth-api";
import { ApiError } from "@/lib/api";
import { makeUser } from "../../fixtures/phase5";
import { errorEnvelope, jsonResponse, okEnvelope, requestBody, stubFetch } from "../../helpers/fetch";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("loginRequest", () => {
  it("POSTs credentials and returns the user", async () => {
    const customer = makeUser();
    const fetchMock = stubFetch((url, init) => {
      if (url === "/api/auth/login" && init.method === "POST") {
        return okEnvelope({ user: customer });
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    await expect(
      loginRequest({ email: "ayesha@example.com", password: "Secret1" }),
    ).resolves.toEqual(customer);

    const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(requestBody(init)).toEqual({ email: "ayesha@example.com", password: "Secret1" });
  });

  it("rejects an unexpected response without a user", async () => {
    stubFetch(() => okEnvelope({}));

    await expect(
      loginRequest({ email: "ayesha@example.com", password: "Secret1" }),
    ).rejects.toMatchObject({ status: 502, code: "INVALID_API_RESPONSE" });
  });

  it("propagates API error envelopes", async () => {
    stubFetch(() => errorEnvelope(401, "INVALID_CREDENTIALS", "Wrong email or password."));

    await expect(
      loginRequest({ email: "ayesha@example.com", password: "wrong" }),
    ).rejects.toMatchObject({ status: 401, code: "INVALID_CREDENTIALS" });
  });
});

describe("registerRequest", () => {
  it("omits a blank photoUrl and POSTs the registration payload", async () => {
    const customer = makeUser();
    const fetchMock = stubFetch((url, init) => {
      if (url === "/api/auth/register" && init.method === "POST") {
        return okEnvelope({ user: customer, requiresApproval: false });
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    await expect(
      registerRequest({
        name: "Ayesha Rahman",
        email: "ayesha@example.com",
        password: "Secret1",
        role: "customer",
        photoUrl: "   ",
      }),
    ).resolves.toEqual({ user: customer, requiresApproval: false });

    const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(requestBody(init)).toEqual({
      name: "Ayesha Rahman",
      email: "ayesha@example.com",
      password: "Secret1",
      role: "customer",
    });
  });

  it("trims a non-empty photoUrl and treats a missing requiresApproval as false", async () => {
    const manager = makeUser({ role: "manager", status: "pending" });
    const fetchMock = stubFetch(() => okEnvelope({ user: manager }));

    await expect(
      registerRequest({
        name: "Karim Store",
        email: "karim@example.com",
        password: "Secret1",
        role: "manager",
        photoUrl: " https://cdn.example.com/k.jpg ",
      }),
    ).resolves.toEqual({ user: manager, requiresApproval: false });

    const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(requestBody(init)).toMatchObject({
      role: "manager",
      photoUrl: "https://cdn.example.com/k.jpg",
    });
  });

  it("flags requiresApproval and rejects responses without a user", async () => {
    stubFetch(() => okEnvelope({ user: makeUser({ status: "pending" }), requiresApproval: true }));
    await expect(
      registerRequest({
        name: "Karim Store",
        email: "karim@example.com",
        password: "Secret1",
        role: "manager",
      }),
    ).resolves.toMatchObject({ requiresApproval: true });

    stubFetch(() => okEnvelope({}));
    await expect(
      registerRequest({
        name: "Ayesha Rahman",
        email: "ayesha@example.com",
        password: "Secret1",
        role: "customer",
      }),
    ).rejects.toMatchObject({ status: 502, code: "INVALID_API_RESPONSE" });
  });
});

describe("forgotPasswordRequest", () => {
  it("returns the server message or a generic default", async () => {
    const fetchMock = stubFetch((url, init) => {
      if (url === "/api/auth/forgot-password" && init.method === "POST") {
        return okEnvelope({ message: "Reset link sent." });
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    await expect(forgotPasswordRequest("ayesha@example.com")).resolves.toEqual({
      message: "Reset link sent.",
    });
    const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(requestBody(init)).toEqual({ email: "ayesha@example.com" });

    stubFetch(() => okEnvelope({}));
    await expect(forgotPasswordRequest("ayesha@example.com")).resolves.toEqual({
      message: "If an account exists for that email, we have sent password reset instructions.",
    });
  });

  it("propagates EMAIL_NOT_CONFIGURED", async () => {
    stubFetch(() => errorEnvelope(503, "EMAIL_NOT_CONFIGURED", "Email not configured"));
    await expect(forgotPasswordRequest("ayesha@example.com")).rejects.toMatchObject({
      status: 503,
      code: "EMAIL_NOT_CONFIGURED",
    });
  });
});

describe("resetPasswordRequest", () => {
  it("POSTs the token and new password", async () => {
    const fetchMock = stubFetch((url, init) => {
      if (url === "/api/auth/reset-password" && init.method === "POST") {
        return okEnvelope({ reset: true });
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    await expect(
      resetPasswordRequest({ token: "abc123", newPassword: "NewSecret1" }),
    ).resolves.toBeUndefined();

    const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(requestBody(init)).toEqual({ token: "abc123", newPassword: "NewSecret1" });
  });
});

describe("buildGoogleAuthPath", () => {
  it("builds the start path with a safe next target only", () => {
    expect(buildGoogleAuthPath()).toBe("/api/auth/google");
    expect(buildGoogleAuthPath(null)).toBe("/api/auth/google");
    expect(buildGoogleAuthPath("/cart?x=1")).toBe("/api/auth/google?next=%2Fcart%3Fx%3D1");
    expect(buildGoogleAuthPath("https://evil.example")).toBe("/api/auth/google");
    expect(buildGoogleAuthPath("//evil.example")).toBe("/api/auth/google");
    expect(buildGoogleAuthPath("/login")).toBe("/api/auth/google");
  });
});

describe("checkGoogleAuthConfigured", () => {
  it("resolves when the server redirects to Google (opaque redirect)", async () => {
    const fetchMock = vi.fn(async () => ({
      type: "opaqueredirect",
      status: 0,
      ok: false,
    }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(checkGoogleAuthConfigured("/cart")).resolves.toBeUndefined();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]).toEqual([
      "/api/auth/google?next=%2Fcart",
      {
        method: "GET",
        credentials: "include",
        redirect: "manual",
        cache: "no-store",
      },
    ]);
  });

  it("resolves for a 3xx redirect response", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => jsonResponse({}, 302)),
    );

    await expect(checkGoogleAuthConfigured()).resolves.toBeUndefined();
  });

  it("throws the server's not-configured error envelope", async () => {
    stubFetch(() =>
      errorEnvelope(503, "GOOGLE_OAUTH_NOT_CONFIGURED", "Google OAuth isn't configured."),
    );

    await expect(checkGoogleAuthConfigured()).rejects.toMatchObject({
      status: 503,
      code: "GOOGLE_OAUTH_NOT_CONFIGURED",
      message: "Google OAuth isn't configured.",
    });
  });

  it("falls back to GOOGLE_OAUTH_NOT_CONFIGURED for non-JSON or code-less responses", async () => {
    stubFetch(() =>
      jsonResponse("html", 503, {
        json: async () => {
          throw new SyntaxError("Unexpected token <");
        },
      }),
    );
    await expect(checkGoogleAuthConfigured()).rejects.toMatchObject({
      status: 503,
      code: "GOOGLE_OAUTH_NOT_CONFIGURED",
    });

    stubFetch(() => jsonResponse({ success: false, error: {} }, 503));
    await expect(checkGoogleAuthConfigured()).rejects.toMatchObject({
      status: 503,
      code: "GOOGLE_OAUTH_NOT_CONFIGURED",
    });
  });

  it("maps network failures to 503 API_UNAVAILABLE", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new TypeError("network down");
      }),
    );

    const error = await checkGoogleAuthConfigured().catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 503, code: "API_UNAVAILABLE" });
  });
});
