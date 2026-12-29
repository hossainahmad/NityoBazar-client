import { vi } from "vitest";

export type FakeResponse = {
  ok: boolean;
  status: number;
  type?: string;
  json: () => Promise<unknown>;
};

export function jsonResponse(
  body: unknown,
  status = 200,
  extra: Record<string, unknown> = {},
): FakeResponse {
  return {
    ok: status >= 200 && status < 300,
    status,
    ...extra,
    json: async () => body,
  };
}

export function okEnvelope<T>(
  data: T,
  options: { meta?: unknown; status?: number } = {},
): FakeResponse {
  const payload: Record<string, unknown> = { success: true, data };
  if (options.meta !== undefined) payload.meta = options.meta;
  return jsonResponse(payload, options.status ?? 200);
}

export function errorEnvelope(
  status: number,
  code: string,
  message: string,
  details?: unknown,
): FakeResponse {
  return jsonResponse(
    {
      success: false,
      error: { code, message, ...(details !== undefined ? { details } : {}) },
    },
    status,
  );
}

type FetchHandler = (
  url: string,
  init: RequestInit & { method: string },
) => FakeResponse | Promise<FakeResponse>;

/** Stubs global fetch with a URL/method handler and returns the mock for assertions. */
export function stubFetch(handler: FetchHandler) {
  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url =
      typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
    const requestInit = { ...init, method: (init?.method ?? "GET").toUpperCase() };
    return (await handler(url, requestInit)) as unknown as Response;
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

export function requestBody(init: RequestInit): unknown {
  if (typeof init.body !== "string") return init.body ?? null;
  return JSON.parse(init.body) as unknown;
}

export function requestUrl(input: RequestInfo | URL): string {
  return typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
}
