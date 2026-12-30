import { afterEach, describe, expect, it, vi } from "vitest";

import {
  AI_CHAT_TIMEOUT_MS,
  fetchAiConversations,
  sendAiChatMessage,
} from "@/features/ai/ai-api";
import {
  makeAiChatResponse,
  makeAiConversationsResponse,
  makeAiUsage,
} from "../../fixtures/ai";
import { makeProduct } from "../../fixtures/catalogue";
import { errorEnvelope, okEnvelope, requestBody, stubFetch } from "../../helpers/fetch";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("fetchAiConversations", () => {
  it("GETs /api/ai/conversations and returns conversations with usage", async () => {
    const payload = makeAiConversationsResponse();
    const fetchMock = stubFetch((url, init) => {
      if (url === "/api/ai/conversations" && init.method === "GET") {
        return okEnvelope(payload);
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    await expect(fetchAiConversations()).resolves.toEqual(payload);
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/ai/conversations",
      expect.objectContaining({ method: "GET", credentials: "include" }),
    );
  });

  it("allows AI chat enough time for the server's Gemini retry window", async () => {
    const timeoutSpy = vi.spyOn(AbortSignal, "timeout");
    try {
      stubFetch(() => okEnvelope(makeAiChatResponse()));
      await sendAiChatMessage({ message: "Show me rice" });
      expect(timeoutSpy).toHaveBeenCalledWith(AI_CHAT_TIMEOUT_MS);
      expect(AI_CHAT_TIMEOUT_MS).toBeGreaterThan(10_000);
    } finally {
      timeoutSpy.mockRestore();
    }
  });

  it("rejects malformed conversations payloads", async () => {
    stubFetch(() => okEnvelope({ conversations: [], usage: { used: 1 } }));
    await expect(fetchAiConversations()).rejects.toMatchObject({
      status: 502,
      code: "INVALID_API_RESPONSE",
    });

    stubFetch(() => okEnvelope({ conversations: "nope", usage: makeAiUsage() }));
    await expect(fetchAiConversations()).rejects.toMatchObject({
      status: 502,
      code: "INVALID_API_RESPONSE",
    });
  });

  it("propagates the explicit not-configured error", async () => {
    stubFetch(() =>
      errorEnvelope(503, "AI_NOT_CONFIGURED", "GEMINI_API_KEY is not configured."),
    );
    await expect(fetchAiConversations()).rejects.toMatchObject({
      status: 503,
      code: "AI_NOT_CONFIGURED",
    });
  });
});

describe("sendAiChatMessage", () => {
  it("POSTs the message and history, returning reply, products and usage", async () => {
    const payload = makeAiChatResponse();
    const fetchMock = stubFetch((url, init) => {
      if (url === "/api/ai/chat" && init.method === "POST") {
        return okEnvelope(payload);
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    await expect(
      sendAiChatMessage({
        message: "Show me tomatoes",
        history: [{ role: "assistant", content: "Hello!" }],
      }),
    ).resolves.toEqual(payload);

    const init = fetchMock.mock.calls[0]![1] as RequestInit;
    expect(init.method).toBe("POST");
    expect(init.credentials).toBe("include");
    expect(requestBody(init)).toEqual({
      message: "Show me tomatoes",
      history: [{ role: "assistant", content: "Hello!" }],
    });
  });

  it("keeps valid product IDs and rejects malformed product cards", async () => {
    const product = makeProduct();
    stubFetch(() =>
      okEnvelope({
        ...makeAiChatResponse(),
        productIds: [product.id, 42, ""],
        products: [product],
      }),
    );
    await expect(sendAiChatMessage({ message: "Hi" })).resolves.toMatchObject({
      productIds: [product.id],
      products: [product],
    });

    stubFetch(() =>
      okEnvelope({
        ...makeAiChatResponse(),
        products: [{ id: "bad" }],
      }),
    );
    await expect(sendAiChatMessage({ message: "Hi" })).rejects.toMatchObject({
      status: 502,
      code: "INVALID_API_RESPONSE",
    });
  });

  it("rejects empty replies and missing usage", async () => {
    stubFetch(() =>
      okEnvelope({ ...makeAiChatResponse(), reply: "   " }),
    );
    await expect(sendAiChatMessage({ message: "Hi" })).rejects.toMatchObject({
      status: 502,
      code: "INVALID_API_RESPONSE",
    });

    stubFetch(() =>
      okEnvelope({
        reply: "Hello",
        productIds: [],
        products: [],
        usage: null,
      }),
    );
    await expect(sendAiChatMessage({ message: "Hi" })).rejects.toMatchObject({
      status: 502,
      code: "INVALID_API_RESPONSE",
    });
  });

  it("propagates daily limit and timeout error codes", async () => {
    stubFetch(() =>
      errorEnvelope(429, "AI_DAILY_LIMIT_REACHED", "Daily limit reached."),
    );
    await expect(sendAiChatMessage({ message: "Hi" })).rejects.toMatchObject({
      status: 429,
      code: "AI_DAILY_LIMIT_REACHED",
    });

    stubFetch(() => errorEnvelope(504, "AI_TIMEOUT", "Gateway timeout."));
    await expect(sendAiChatMessage({ message: "Hi" })).rejects.toMatchObject({
      status: 504,
      code: "AI_TIMEOUT",
    });
  });
});
