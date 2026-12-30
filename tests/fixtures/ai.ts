import type { AiChatResponse, AiConversation, AiConversationsResponse, AiUsage } from "@/types/ai";
import { makeProduct } from "./catalogue";

export function makeAiUsage(overrides: Partial<AiUsage> = {}): AiUsage {
  return {
    date: "2026-12-30",
    used: 1,
    limit: 30,
    remaining: 29,
    ...overrides,
  };
}

export function makeAiConversation(overrides: Partial<AiConversation> = {}): AiConversation {
  return {
    id: "conv-1",
    messages: [],
    createdAt: "2026-12-30T08:00:00.000Z",
    updatedAt: "2026-12-30T08:00:00.000Z",
    ...overrides,
  };
}

export function makeAiConversationsResponse(
  overrides: Partial<AiConversationsResponse> = {},
): AiConversationsResponse {
  return {
    conversations: [],
    usage: makeAiUsage({ used: 0, remaining: 30 }),
    ...overrides,
  };
}

export function makeAiChatResponse(overrides: Partial<AiChatResponse> = {}): AiChatResponse {
  const product = makeProduct();
  return {
    reply: "Fresh Tomatoes are available at Shonali Bazar for ৳52 per 1 kg.",
    productIds: [product.id],
    products: [product],
    usage: makeAiUsage(),
    ...overrides,
  };
}
