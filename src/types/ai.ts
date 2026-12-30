import type { ProductSummary } from "@/lib/catalogue";

export const AI_MESSAGE_MAX_LENGTH = 1000;
export const AI_SUGGESTED_PROMPTS = [
  "Show me fresh vegetables under ৳100",
  "I need ingredients for a healthy breakfast",
  "Find cooking essentials that are in stock",
  "What healthy snacks are on sale today?",
] as const;

export type AiMessageRole = "user" | "assistant";

export type AiConversationMessage = {
  role: AiMessageRole;
  content: string;
  productIds: string[];
  /** Product cards re-resolved from the live catalogue by the server. */
  products: ProductSummary[];
  createdAt: string;
};

export type AiConversation = {
  id: string;
  messages: AiConversationMessage[];
  createdAt: string;
  updatedAt: string;
};

export type AiUsage = {
  date: string;
  used: number;
  limit: number;
  remaining: number;
};

export type AiConversationsResponse = {
  conversations: AiConversation[];
  usage: AiUsage;
};

export type AiChatInput = {
  message: string;
  /** Optional recent turns; the server prefers its stored history after the first turn. */
  history?: Array<{ role: AiMessageRole; content: string }>;
};

export type AiChatResponse = {
  reply: string;
  productIds: string[];
  products: ProductSummary[];
  usage: AiUsage;
};
