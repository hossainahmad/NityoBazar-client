/**
 * Server-side API client for the Express catalogue service.
 *
 * Browser requests go through the Next.js `/api/*` rewrite (see next.config.ts);
 * server components and the proxy call the API origin directly. All responses
 * share the `{ success, data, meta? }` / `{ success: false, error }` envelope.
 */
export const API_ORIGIN = (process.env.API_ORIGIN ?? "http://localhost:4000").replace(/\/+$/, "");

const REQUEST_TIMEOUT_MS = 10_000;
const UNAVAILABLE_MESSAGE =
  "We couldn't reach the NityoBazar catalogue right now. Please try again in a moment.";
const INVALID_RESPONSE_MESSAGE = "The NityoBazar catalogue returned an unexpected response.";

/** Typed API failure carrying the HTTP status and stable error code. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export type ApiGetOptions = {
  /** Forwarded as the `Cookie` header — used for the server-side session check. */
  cookieHeader?: string;
  signal?: AbortSignal;
};

export type ApiMeta = Record<string, unknown>;

type ApiSuccessEnvelope<T> = {
  success: true;
  data: T;
  meta?: unknown;
};

type ApiFailureEnvelope = {
  success: false;
  error?: {
    code?: unknown;
    message?: unknown;
    details?: unknown;
  };
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function buildSignal(signal?: AbortSignal): AbortSignal | undefined {
  const timeoutSignal =
    typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function"
      ? AbortSignal.timeout(REQUEST_TIMEOUT_MS)
      : undefined;

  if (!signal) return timeoutSignal;
  if (!timeoutSignal) return signal;

  if (typeof AbortSignal.any === "function") {
    return AbortSignal.any([signal, timeoutSignal]);
  }
  return signal;
}

function failureFromEnvelope(payload: unknown, status: number): ApiError {
  if (isRecord(payload) && payload.success === false) {
    const failure = payload as ApiFailureEnvelope;
    const error = isRecord(failure.error) ? failure.error : {};
    const code = typeof error.code === "string" && error.code ? error.code : "API_ERROR";
    const message =
      typeof error.message === "string" && error.message
        ? error.message
        : `The request failed with status ${status}.`;
    return new ApiError(status, code, message, error.details);
  }

  return new ApiError(status, "API_ERROR", `The request failed with status ${status}.`);
}

async function requestEnvelope<T>(
  path: string,
  options: ApiGetOptions = {},
): Promise<{ data: T; meta: unknown }> {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (options.cookieHeader) headers.Cookie = options.cookieHeader;

  let response: Response;
  try {
    response = await fetch(`${API_ORIGIN}${path}`, {
      method: "GET",
      headers,
      cache: "no-store",
      signal: buildSignal(options.signal),
    });
  } catch (error) {
    throw new ApiError(
      503,
      "API_UNAVAILABLE",
      UNAVAILABLE_MESSAGE,
      error instanceof Error ? error.message : undefined,
    );
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    if (!response.ok) {
      throw new ApiError(response.status, "API_ERROR", `The request failed with status ${response.status}.`);
    }
    throw new ApiError(502, "INVALID_API_RESPONSE", INVALID_RESPONSE_MESSAGE);
  }

  if (!response.ok) {
    throw failureFromEnvelope(payload, response.status);
  }

  if (!isRecord(payload) || payload.success !== true || !("data" in payload)) {
    throw new ApiError(502, "INVALID_API_RESPONSE", INVALID_RESPONSE_MESSAGE);
  }

  const envelope = payload as ApiSuccessEnvelope<T>;
  return { data: envelope.data, meta: envelope.meta };
}

/** Fetches an API envelope's `data` payload. */
export async function apiGet<T>(path: string, options: ApiGetOptions = {}): Promise<T> {
  const { data } = await requestEnvelope<T>(path, options);
  return data;
}

/** Fetches an API envelope's `data` payload together with its pagination `meta`. */
export async function apiGetWithMeta<T>(
  path: string,
  options: ApiGetOptions = {},
): Promise<{ data: T; meta: ApiMeta | undefined }> {
  const { data, meta } = await requestEnvelope<T>(path, options);
  return { data, meta: isRecord(meta) ? meta : undefined };
}
