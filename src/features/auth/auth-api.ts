import { ApiError, browserSend } from "@/lib/api";
import { buildLoginHref, getSafeRedirectPath } from "@/lib/routes";
import type { SessionUser } from "@/types/auth";

export type RegisterRole = "customer" | "manager";

export type RegisterInput = {
  name: string;
  email: string;
  password: string;
  role: RegisterRole;
  photoUrl?: string;
};

export type RegisterResult = {
  user: SessionUser;
  requiresApproval: boolean;
};

export async function loginRequest(input: { email: string; password: string }): Promise<SessionUser> {
  const data = await browserSend<{ user: SessionUser }>("/api/auth/login", {
    method: "POST",
    body: input,
  });
  if (!data?.user) {
    throw new ApiError(502, "INVALID_API_RESPONSE", "The sign-in service returned an unexpected response.");
  }
  return data.user;
}

export async function registerRequest(input: RegisterInput): Promise<RegisterResult> {
  const body: RegisterInput = {
    name: input.name,
    email: input.email,
    password: input.password,
    role: input.role,
  };
  if (input.photoUrl && input.photoUrl.trim() !== "") {
    body.photoUrl = input.photoUrl.trim();
  }

  const data = await browserSend<Partial<RegisterResult>>("/api/auth/register", {
    method: "POST",
    body,
  });
  if (!data?.user) {
    throw new ApiError(502, "INVALID_API_RESPONSE", "The registration service returned an unexpected response.");
  }
  return { user: data.user, requiresApproval: Boolean(data.requiresApproval) };
}

export async function forgotPasswordRequest(email: string): Promise<{ message: string }> {
  const data = await browserSend<{ message?: string }>("/api/auth/forgot-password", {
    method: "POST",
    body: { email },
  });
  return {
    message:
      data?.message ??
      "If an account exists for that email, we have sent password reset instructions.",
  };
}

export async function resetPasswordRequest(input: {
  token: string;
  newPassword: string;
}): Promise<void> {
  await browserSend<{ reset: boolean }>("/api/auth/reset-password", {
    method: "POST",
    body: input,
  });
}

/**
 * Builds the same-origin Google OAuth start path with a safe `next` target.
 * The Express route redirects to Google when OAuth credentials are configured.
 */
export function buildGoogleAuthPath(nextPath?: string | null): string {
  const safeNext = getSafeRedirectPath(nextPath);
  if (!safeNext) return "/api/auth/google";
  return `/api/auth/google?next=${encodeURIComponent(safeNext)}`;
}

/**
 * Probes `GET /api/auth/google` without following redirects. A configured
 * server answers with a 302 to Google (opaque redirect in the browser); an
 * unconfigured server answers with a JSON 503 error envelope. This lets the UI
 * explain the blocked path instead of navigating the tab to a bare JSON error.
 */
export async function checkGoogleAuthConfigured(nextPath?: string | null): Promise<void> {
  const path = buildGoogleAuthPath(nextPath);
  let response: Response;

  try {
    response = await fetch(path, {
      method: "GET",
      credentials: "include",
      redirect: "manual",
      cache: "no-store",
    });
  } catch {
    throw new ApiError(
      503,
      "API_UNAVAILABLE",
      "We couldn't reach NityoBazar right now. Please check your connection and try again.",
    );
  }

  const redirected =
    response.type === "opaqueredirect" || (response.status >= 300 && response.status < 400);
  if (redirected) return;

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new ApiError(
      response.status || 502,
      "GOOGLE_OAUTH_NOT_CONFIGURED",
      "Google sign-in isn't configured on this server yet.",
    );
  }

  const envelope =
    typeof payload === "object" && payload !== null
      ? (payload as { success?: unknown; error?: { code?: unknown; message?: unknown } })
      : null;
  const code =
    typeof envelope?.error?.code === "string" ? envelope.error.code : "GOOGLE_OAUTH_NOT_CONFIGURED";
  const message =
    typeof envelope?.error?.message === "string"
      ? envelope.error.message
      : "Google sign-in isn't configured on this server yet.";

  throw new ApiError(response.status || 502, code, message);
}

export function startGoogleAuth(nextPath?: string | null): void {
  window.location.assign(buildGoogleAuthPath(nextPath));
}

/** Re-exported for components that need the login URL preserving the intended route. */
export { buildLoginHref };
