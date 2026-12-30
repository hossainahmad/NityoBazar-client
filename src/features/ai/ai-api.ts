import { ApiError, browserGet, browserSend } from "@/lib/api";
import type { ProductSummary } from "@/lib/catalogue";
import type {
  AiChatInput,
  AiChatResponse,
  AiConversation,
  AiConversationsResponse,
  AiUsage,
} from "@/types/ai";

/**
 * The server retries a slow/failed Gemini call (25s per attempt, two attempts),
 * so the browser must wait longer than its default 10s API timeout.
 */
export const AI_CHAT_TIMEOUT_MS = 65_000;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isUsage(value: unknown): value is AiUsage {
  return (
    isRecord(value) &&
    typeof value.date === "string" &&
    typeof value.used === "number" &&
    typeof value.limit === "number" &&
    typeof value.remaining === "number"
  );
}

function isProductSummary(value: unknown): value is ProductSummary {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.name === "string" &&
    typeof value.slug === "string" &&
    Array.isArray(value.images) &&
    isRecord(value.category) &&
    isRecord(value.store)
  );
}

function invalidResponse(): ApiError {
  return new ApiError(
    502,
    "INVALID_API_RESPONSE",
    "The shopping assistant returned an unexpected response.",
  );
}

export async function fetchAiConversations(
  signal?: AbortSignal,
): Promise<AiConversationsResponse> {
  const data = await browserGet<{ conversations?: unknown; usage?: unknown }>(
    "/api/ai/conversations",
    { signal },
  );
  if (!isRecord(data) || !Array.isArray(data.conversations) || !isUsage(data.usage)) {
    throw invalidResponse();
  }
  return {
    conversations: data.conversations as AiConversation[],
    usage: data.usage,
  };
}

export async function sendAiChatMessage(
  input: AiChatInput,
  signal?: AbortSignal,
): Promise<AiChatResponse> {
  const data = await browserSend<{
    reply?: unknown;
    productIds?: unknown;
    products?: unknown;
    usage?: unknown;
  }>("/api/ai/chat", {
    method: "POST",
    body: input,
    signal,
    timeoutMs: AI_CHAT_TIMEOUT_MS,
  });

  if (
    !isRecord(data) ||
    typeof data.reply !== "string" ||
    data.reply.trim() === "" ||
    !Array.isArray(data.productIds) ||
    !Array.isArray(data.products) ||
    !data.products.every(isProductSummary) ||
    !isUsage(data.usage)
  ) {
    throw invalidResponse();
  }

  const productIds = data.productIds.filter(
    (id): id is string => typeof id === "string" && id.length > 0,
  );

  return {
    reply: data.reply,
    productIds,
    products: data.products,
    usage: data.usage,
  };
}
