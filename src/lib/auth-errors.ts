import { ApiError } from "@/lib/api";

/** Human-friendly messages for stable API error codes across auth, cart, orders and profile. */
const ERROR_MESSAGES: Record<string, string> = {
  // Auth & session
  INVALID_CREDENTIALS: "The email or password you entered is incorrect.",
  ACCOUNT_PENDING_APPROVAL:
    "Your store manager account is awaiting administrator approval. You can sign in once it is activated.",
  ACCOUNT_INACTIVE: "This account has been deactivated. Please contact NityoBazar support.",
  EMAIL_IN_USE: "An account with this email already exists. Try logging in instead.",
  EMAIL_NOT_CONFIGURED:
    "Password reset email delivery isn't configured on this server yet. Please contact support.",
  INVALID_RESET_TOKEN: "This password reset link is invalid or has expired. Request a new one.",
  GOOGLE_OAUTH_NOT_CONFIGURED: "Google sign-in isn't configured on this server yet.",
  PASSWORD_NOT_SET:
    "This account signs in with Google and doesn't have a password to change.",
  INVALID_CURRENT_PASSWORD: "Your current password is incorrect.",
  UPLOAD_NOT_CONFIGURED:
    "Image uploads aren't configured on this server yet. Paste a photo URL instead.",
  UNAUTHENTICATED: "Your session has expired. Please sign in again.",
  INVALID_ACCESS_TOKEN: "Your session has expired. Please sign in again.",
  INVALID_REFRESH_TOKEN: "Your session has expired. Please sign in again.",
  RATE_LIMITED: "Too many requests. Please wait a moment and try again.",
  // Cart
  PRODUCT_NOT_FOUND: "This product is no longer available.",
  CART_ITEM_NOT_FOUND: "This item is no longer in your cart.",
  CART_QUANTITY_LIMIT: "You can add at most 99 units of a product.",
  INSUFFICIENT_STOCK: "The requested quantity is more than the available stock.",
  // Checkout, orders & payments
  CART_EMPTY: "Your cart is empty. Add at least one item before checking out.",
  CART_ITEMS_UNAVAILABLE:
    "Some items in your cart are no longer available. Review your cart and try again.",
  PROFILE_NOT_FOUND: "Your profile could not be found. Please sign in again.",
  ORDER_NOT_FOUND: "We couldn't find that order.",
  ORDER_NOT_CANCELLABLE:
    "This order can no longer be cancelled because it is already being processed or completed.",
  ORDER_NOT_AVAILABLE: "The order for this payment is no longer available.",
  PAYMENT_NOT_FOUND: "We couldn't find that payment.",
  PAYMENT_NOT_CONFIGURED: "Online payments aren't configured on this server yet. Choose cash on delivery.",
  PAYMENT_INIT_FAILED:
    "We couldn't start the online payment and no order was placed. Please try again or choose cash on delivery.",
  PAYMENT_NOT_RETRYABLE: "This payment can no longer be retried.",
  PAYMENT_VALIDATION_MISMATCH:
    "We couldn't verify this payment with the gateway, so no payment was recorded.",
  // Store manager workspace
  MANAGER_STORE_NOT_FOUND:
    "No store is assigned to your manager account yet. Please contact an administrator.",
  CATEGORY_NOT_FOUND: "Selected category was not found.",
  CATEGORY_INACTIVE: "Selected category is no longer available.",
  INVALID_ORDER_STATUS_TRANSITION:
    "This order status change isn't allowed. Refresh the page to see the latest status.",
  ORDER_STATUS_CHANGED:
    "The order status changed while you were updating it. Refresh and try again.",
};

/** Error codes sent to `/login?error=…` by the Google OAuth callback. */
const OAUTH_ERROR_MESSAGES: Record<string, string> = {
  google_not_configured: "Google sign-in isn't configured on this server yet.",
  google_cancelled: "Google sign-in was cancelled.",
  google_auth_failed: "We couldn't complete Google sign-in. Please try again.",
  oauth_state_invalid: "Your sign-in session expired or was invalid. Please try again.",
  google_email_unverified: "Your Google email address isn't verified, so we can't sign you in.",
  google_account_conflict:
    "This email is already linked to a different Google account. Try another sign-in method.",
  account_pending_approval:
    "Your store manager account is awaiting administrator approval. You can sign in once it is activated.",
  account_inactive: "This account has been deactivated. Please contact NityoBazar support.",
};

export function apiErrorMessage(error: unknown, fallback = "Something went wrong. Please try again."): string {
  if (error instanceof ApiError) {
    return ERROR_MESSAGES[error.code] ?? error.message ?? fallback;
  }
  if (error instanceof Error) return error.message || fallback;
  return fallback;
}

/** Alias used by auth forms; shares the same stable-code mapping. */
export const authErrorMessage = apiErrorMessage;

export function oauthErrorMessage(code: string | null | undefined): string | null {
  if (!code) return null;
  return OAUTH_ERROR_MESSAGES[code] ?? null;
}

export function isApiErrorCode(error: unknown, ...codes: string[]): boolean {
  return error instanceof ApiError && codes.includes(error.code);
}
