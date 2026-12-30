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
const BROWSER_UNAVAILABLE_MESSAGE =
  "We couldn't reach NityoBazar right now. Please check your connection and try again.";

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
  /** Override the default 10-second request timeout (e.g. long AI calls). */
  timeoutMs?: number;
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

function buildSignal(
  signal?: AbortSignal,
  timeoutMs: number = REQUEST_TIMEOUT_MS,
): AbortSignal | undefined {
  const timeoutSignal =
    typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function"
      ? AbortSignal.timeout(timeoutMs)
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
      signal: buildSignal(options.signal, options.timeoutMs),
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

/* -------------------------------------------------------------------------- */
/* Browser API client (same-origin `/api/*` Next.js rewrite)                  */
/* -------------------------------------------------------------------------- */

export type BrowserRequestOptions = {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  /** JSON-serialisable body, or a FormData instance for uploads. */
  body?: unknown;
  signal?: AbortSignal;
  headers?: Record<string, string>;
  /** Override the default 10-second request timeout (e.g. long AI calls). */
  timeoutMs?: number;
};

/**
 * Calls the API through the same-origin `/api/*` rewrite with httpOnly session
 * cookies. Browser code never talks to the Express origin directly, so auth
 * cookies stay first-party and CSRF origin checks pass via the Next proxy.
 */
async function browserRequestEnvelope<T>(
  path: string,
  options: BrowserRequestOptions = {},
): Promise<{ data: T; meta: unknown }> {
  const method = options.method ?? "GET";
  const headers: Record<string, string> = {
    Accept: "application/json",
    ...(options.headers ?? {}),
  };

  let body: BodyInit | undefined;
  if (options.body instanceof FormData) {
    body = options.body;
  } else if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(options.body);
  }

  let response: Response;
  try {
    response = await fetch(path, {
      method,
      headers,
      body,
      credentials: "include",
      cache: "no-store",
      signal: buildSignal(options.signal, options.timeoutMs),
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw error;
    }
    throw new ApiError(
      503,
      "API_UNAVAILABLE",
      BROWSER_UNAVAILABLE_MESSAGE,
      error instanceof Error ? error.message : undefined,
    );
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    if (!response.ok) {
      throw new ApiError(
        response.status,
        "API_ERROR",
        `The request failed with status ${response.status}.`,
      );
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

/** Browser GET returning the envelope `data` payload. */
export async function browserGet<T>(
  path: string,
  options: Omit<BrowserRequestOptions, "method" | "body"> = {},
): Promise<T> {
  const { data } = await browserRequestEnvelope<T>(path, { ...options, method: "GET" });
  return data;
}

/** Browser GET returning both `data` and object `meta`. */
export async function browserGetWithMeta<T>(
  path: string,
  options: Omit<BrowserRequestOptions, "method" | "body"> = {},
): Promise<{ data: T; meta: ApiMeta | undefined }> {
  const { data, meta } = await browserRequestEnvelope<T>(path, { ...options, method: "GET" });
  return { data, meta: isRecord(meta) ? meta : undefined };
}

/** Browser mutation (POST/PATCH/PUT/DELETE) returning the envelope `data` payload. */
export async function browserSend<T>(
  path: string,
  options: Omit<BrowserRequestOptions, "method"> & {
    method: "POST" | "PATCH" | "PUT" | "DELETE";
  },
): Promise<T> {
  const { data } = await browserRequestEnvelope<T>(path, options);
  return data;
}

/** Uploads a single image file to Cloudinary through the API upload endpoint. */
export async function browserUploadImage(
  file: File,
  folder: "avatars" | "products" | "stores" = "avatars",
): Promise<{ url: string; publicId: string }> {
  const formData = new FormData();
  formData.set("folder", folder);
  formData.set("image", file);
  const { data } = await browserRequestEnvelope<{ image: { url: string; publicId: string } }>(
    "/api/uploads/image",
    { method: "POST", body: formData },
  );
  return data.image;
}
