import { describe, expect, it } from "vitest";

import {
  apiErrorMessage,
  authErrorMessage,
  isApiErrorCode,
  oauthErrorMessage,
} from "@/lib/auth-errors";
import { ApiError } from "@/lib/api";

describe("apiErrorMessage", () => {
  it("maps stable API error codes to human-friendly messages", () => {
    expect(apiErrorMessage(new ApiError(401, "INVALID_CREDENTIALS", "raw"))).toBe(
      "The email or password you entered is incorrect.",
    );
    expect(apiErrorMessage(new ApiError(403, "ACCOUNT_PENDING_APPROVAL", "raw"))).toContain(
      "awaiting administrator approval",
    );
    expect(apiErrorMessage(new ApiError(503, "EMAIL_NOT_CONFIGURED", "raw"))).toContain(
      "Password reset email delivery isn't configured",
    );
    expect(apiErrorMessage(new ApiError(400, "PASSWORD_NOT_SET", "raw"))).toContain(
      "doesn't have a password to change",
    );
    expect(apiErrorMessage(new ApiError(409, "INSUFFICIENT_STOCK", "raw"))).toBe(
      "The requested quantity is more than the available stock.",
    );
    expect(apiErrorMessage(new ApiError(503, "PAYMENT_NOT_CONFIGURED", "raw"))).toContain(
      "Online payments aren't configured",
    );
    expect(apiErrorMessage(new ApiError(503, "UPLOAD_NOT_CONFIGURED", "raw"))).toContain(
      "Image uploads aren't configured",
    );
  });

  it("maps store manager workspace error codes", () => {
    expect(apiErrorMessage(new ApiError(404, "MANAGER_STORE_NOT_FOUND", "raw"))).toContain(
      "No store is assigned to your manager account yet",
    );
    expect(apiErrorMessage(new ApiError(404, "CATEGORY_NOT_FOUND", "raw"))).toBe(
      "Selected category was not found.",
    );
    expect(apiErrorMessage(new ApiError(422, "CATEGORY_INACTIVE", "raw"))).toBe(
      "Selected category is no longer available.",
    );
    expect(apiErrorMessage(new ApiError(409, "INVALID_ORDER_STATUS_TRANSITION", "raw"))).toBe(
      "This order status change isn't allowed. Refresh the page to see the latest status.",
    );
    expect(apiErrorMessage(new ApiError(409, "ORDER_STATUS_CHANGED", "raw"))).toBe(
      "The order status changed while you were updating it. Refresh and try again.",
    );
  });

  it("maps administrator workspace error codes", () => {
    expect(apiErrorMessage(new ApiError(404, "STORE_NOT_FOUND", "raw"))).toBe(
      "That store could not be found. Refresh the page and try again.",
    );
    expect(apiErrorMessage(new ApiError(409, "STORE_HAS_DEPENDENCIES", "raw"))).toContain(
      "still has products or orders",
    );
    expect(apiErrorMessage(new ApiError(409, "CATEGORY_HAS_PRODUCTS", "raw"))).toContain(
      "still has products",
    );
    expect(apiErrorMessage(new ApiError(404, "MANAGER_NOT_FOUND", "raw"))).toBe(
      "That manager account could not be found.",
    );
    expect(apiErrorMessage(new ApiError(409, "MANAGER_NOT_ACTIVE", "raw"))).toBe(
      "Only active manager accounts can be assigned to a store.",
    );
    expect(apiErrorMessage(new ApiError(409, "MANAGER_ALREADY_ASSIGNED", "raw"))).toBe(
      "This manager is already assigned to another store.",
    );
    expect(apiErrorMessage(new ApiError(409, "SLUG_TAKEN", "raw"))).toBe(
      "That slug is already in use. Choose a different one.",
    );
  });

  it("maps shopping assistant error codes", () => {
    expect(apiErrorMessage(new ApiError(503, "AI_NOT_CONFIGURED", "raw"))).toBe(
      "The shopping assistant isn't configured on this server yet. Add GEMINI_API_KEY on the server to enable it.",
    );
    expect(apiErrorMessage(new ApiError(429, "AI_DAILY_LIMIT_REACHED", "raw"))).toContain(
      "today's limit of shopping assistant messages",
    );
    expect(apiErrorMessage(new ApiError(504, "AI_TIMEOUT", "raw"))).toContain(
      "took too long to respond",
    );
    expect(apiErrorMessage(new ApiError(502, "AI_UPSTREAM_ERROR", "raw"))).toContain(
      "temporarily unavailable",
    );
    expect(apiErrorMessage(new ApiError(502, "AI_EMPTY_RESPONSE", "raw"))).toContain(
      "returned an empty answer",
    );
  });

  it("falls back to the API message for unmapped codes", () => {
    expect(apiErrorMessage(new ApiError(400, "VALIDATION_ERROR", "Name is too short."))).toBe(
      "Name is too short.",
    );
  });

  it("uses Error messages and falls back for non-errors", () => {
    expect(apiErrorMessage(new Error("Network failed"))).toBe("Network failed");
    expect(apiErrorMessage(new Error(""))).toBe("Something went wrong. Please try again.");
    expect(apiErrorMessage("plain string")).toBe("Something went wrong. Please try again.");
    expect(apiErrorMessage(null, "Custom fallback")).toBe("Custom fallback");
  });

  it("authErrorMessage is an alias for apiErrorMessage", () => {
    expect(authErrorMessage).toBe(apiErrorMessage);
  });
});

describe("oauthErrorMessage", () => {
  it("maps OAuth callback error codes", () => {
    expect(oauthErrorMessage("google_not_configured")).toBe(
      "Google sign-in isn't configured on this server yet.",
    );
    expect(oauthErrorMessage("google_cancelled")).toBe("Google sign-in was cancelled.");
    expect(oauthErrorMessage("account_pending_approval")).toContain("administrator approval");
  });

  it("returns null for missing or unknown codes", () => {
    expect(oauthErrorMessage(null)).toBeNull();
    expect(oauthErrorMessage(undefined)).toBeNull();
    expect(oauthErrorMessage("")).toBeNull();
    expect(oauthErrorMessage("unknown_code")).toBeNull();
  });
});

describe("isApiErrorCode", () => {
  it("matches only ApiError instances with one of the requested codes", () => {
    const error = new ApiError(409, "INSUFFICIENT_STOCK", "raw");
    expect(isApiErrorCode(error, "INSUFFICIENT_STOCK")).toBe(true);
    expect(isApiErrorCode(error, "CART_EMPTY", "INSUFFICIENT_STOCK")).toBe(true);
    expect(isApiErrorCode(error, "CART_EMPTY")).toBe(false);
    expect(isApiErrorCode(new Error("INSUFFICIENT_STOCK"), "INSUFFICIENT_STOCK")).toBe(false);
    expect(isApiErrorCode(null, "INSUFFICIENT_STOCK")).toBe(false);
  });
});
