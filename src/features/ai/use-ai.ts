"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { fetchAiConversations, sendAiChatMessage } from "@/features/ai/ai-api";
import { queryKeys } from "@/lib/query-keys";
import { useAuth } from "@/providers/auth-provider";
import type {
  AiChatInput,
  AiConversation,
  AiConversationsResponse,
} from "@/types/ai";

/** Assistant conversation history is private to the signed-in session. */
function useCanFetchAi(): boolean {
  const { status } = useAuth();
  return status === "authenticated";
}

export function useAiConversations() {
  const enabled = useCanFetchAi();
  return useQuery({
    queryKey: queryKeys.aiConversations,
    queryFn: ({ signal }) => fetchAiConversations(signal),
    enabled,
    retry: false,
  });
}

export function useSendAiMessage() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: AiChatInput) => sendAiChatMessage(input),
    onSuccess: (result, input) => {
      const now = new Date().toISOString();

      queryClient.setQueryData<AiConversationsResponse>(
        queryKeys.aiConversations,
        (current) => {
          const existing = current?.conversations ?? [];
          const [first, ...rest] = existing;
          const userMessage = {
            role: "user" as const,
            content: input.message,
            productIds: [],
            products: [],
            createdAt: now,
          };
          const assistantMessage = {
            role: "assistant" as const,
            content: result.reply,
            productIds: result.productIds,
            products: result.products,
            createdAt: now,
          };

          if (first) {
            const updated: AiConversation = {
              ...first,
              messages: [...first.messages, userMessage, assistantMessage],
              updatedAt: now,
            };
            return { conversations: [updated, ...rest], usage: result.usage };
          }

          return {
            conversations: [
              {
                id: `local-${now}`,
                messages: [userMessage, assistantMessage],
                createdAt: now,
                updatedAt: now,
              },
            ],
            usage: result.usage,
          };
        },
      );

      // Reconcile with the server's canonical stored history and usage counters.
      void queryClient.invalidateQueries({ queryKey: queryKeys.aiConversations });
    },
  });
}
