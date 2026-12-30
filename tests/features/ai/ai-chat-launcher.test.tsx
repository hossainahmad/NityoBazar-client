import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AiChatLauncher } from "@/features/ai/components/ai-chat-launcher";
import {
  makeAiChatResponse,
  makeAiConversation,
  makeAiConversationsResponse,
  makeAiUsage,
} from "../../fixtures/ai";
import { makeProduct } from "../../fixtures/catalogue";
import { makeCart, makeUser } from "../../fixtures/phase5";
import {
  errorEnvelope,
  okEnvelope,
  requestBody,
  stubFetch,
  type FakeResponse,
} from "../../helpers/fetch";
import { renderWithProviders } from "../../helpers/render";

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/shop",
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    refresh: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    prefetch: vi.fn(),
  }),
}));

const customer = makeUser();

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

async function openAssistant(): Promise<ReturnType<typeof userEvent.setup>> {
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: "Ask Nityo, open shopping assistant" }));
  await screen.findByRole("dialog", { name: "Nityo shopping assistant" });
  return user;
}

describe("AiChatLauncher", () => {
  it("shows a guest sign-in CTA without calling the assistant API", async () => {
    const fetchMock = stubFetch(() => errorEnvelope(500, "UNEXPECTED", "Should not be called"));
    renderWithProviders(<AiChatLauncher />, { user: null });

    await openAssistant();

    expect(
      screen.getByRole("heading", { name: "Sign in to chat with Nityo" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Sign in to chat" })).toHaveAttribute(
      "href",
      "/login?next=%2Fshop",
    );
    expect(screen.queryByLabelText("Message the shopping assistant")).not.toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();

    await userEvent.setup().click(
      screen.getByRole("button", { name: "Close shopping assistant" }),
    );
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
  });

  it("sends a suggested prompt, shows a loading indicator and renders product cards with add to cart", async () => {
    const user = userEvent.setup();
    const response = makeAiChatResponse();
    const prompt = "Show me fresh vegetables under ৳100";
    let chatCalls = 0;
    let resolveChat: ((value: FakeResponse) => void) | null = null;
    const chatPromise = new Promise<FakeResponse>((resolve) => {
      resolveChat = resolve;
    });

    const fetchMock = stubFetch((url, init) => {
      if (url === "/api/ai/conversations" && init.method === "GET") {
        if (chatCalls > 0) {
          return okEnvelope(
            makeAiConversationsResponse({
              conversations: [
                makeAiConversation({
                  messages: [
                    {
                      role: "user",
                      content: prompt,
                      productIds: [],
                      products: [],
                      createdAt: "2026-12-30T08:01:00.000Z",
                    },
                    {
                      role: "assistant",
                      content: response.reply,
                      productIds: response.productIds,
                      products: response.products,
                      createdAt: "2026-12-30T08:01:01.000Z",
                    },
                  ],
                }),
              ],
              usage: response.usage,
            }),
          );
        }
        return okEnvelope(makeAiConversationsResponse());
      }
      if (url === "/api/ai/chat" && init.method === "POST") {
        chatCalls += 1;
        return chatPromise;
      }
      if (url === "/api/cart/items" && init.method === "POST") {
        return okEnvelope({ cart: makeCart() });
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    renderWithProviders(<AiChatLauncher />, { user: customer });
    await openAssistant();

    expect(
      await screen.findByRole("heading", { name: "Ask about products, prices & stock" }),
    ).toBeInTheDocument();
    expect(screen.getByText("30 of 30 messages left today")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: prompt }));

    expect(screen.getByText(prompt)).toBeInTheDocument();
    expect(
      screen.getByRole("status", { name: "Shopping assistant is thinking" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Message the shopping assistant")).toBeDisabled();

    const postCall = fetchMock.mock.calls.find(
      ([url, init]) => url === "/api/ai/chat" && (init as RequestInit).method === "POST",
    );
    expect(requestBody((postCall?.[1] ?? {}) as RequestInit)).toEqual({
      message: prompt,
      history: [],
    });

    await act(async () => {
      resolveChat!(okEnvelope(response));
      await chatPromise;
    });

    expect(await screen.findByText(response.reply)).toBeInTheDocument();
    expect(screen.getByText("29 of 30 messages left today")).toBeInTheDocument();

    const card = document.querySelector('[data-ai-product-card="fresh-tomatoes"]') as HTMLElement;
    expect(card).not.toBeNull();
    const cardScope = within(card);
    expect(cardScope.getByRole("link", { name: "Fresh Tomatoes" })).toHaveAttribute(
      "href",
      "/products/fresh-tomatoes",
    );
    expect(cardScope.getByText("৳52")).toBeInTheDocument();
    expect(cardScope.getByText("Shonali Bazar")).toBeInTheDocument();

    await user.click(cardScope.getByRole("button", { name: "Add to cart: Fresh Tomatoes" }));
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/cart/items",
        expect.objectContaining({ method: "POST", credentials: "include" }),
      );
    });
    expect(toast.success).toHaveBeenCalledWith(
      "Fresh Tomatoes added to cart",
      expect.objectContaining({ description: expect.any(String) }),
    );
  });

  it("sends a typed message on Enter and includes recent history", async () => {
    const user = userEvent.setup();
    const response = makeAiChatResponse({
      reply: "Try our seasonal mangoes.",
      productIds: [],
      products: [],
    });
    let posted = false;
    const storedMessages = [
      {
        role: "user" as const,
        content: "Hi",
        productIds: [],
        products: [],
        createdAt: "2026-12-30T08:00:00.000Z",
      },
      {
        role: "assistant" as const,
        content: "Hello! What are you shopping for?",
        productIds: [],
        products: [],
        createdAt: "2026-12-30T08:00:01.000Z",
      },
    ];
    const fetchMock = stubFetch((url, init) => {
      if (url === "/api/ai/conversations" && init.method === "GET") {
        return okEnvelope(
          makeAiConversationsResponse({
            conversations: [
              makeAiConversation({
                messages: posted
                  ? [
                      ...storedMessages,
                      {
                        role: "user",
                        content: "Any sweet fruit?",
                        productIds: [],
                        products: [],
                        createdAt: "2026-12-30T08:01:00.000Z",
                      },
                      {
                        role: "assistant",
                        content: response.reply,
                        productIds: [],
                        products: [],
                        createdAt: "2026-12-30T08:01:01.000Z",
                      },
                    ]
                  : storedMessages,
              }),
            ],
          }),
        );
      }
      if (url === "/api/ai/chat" && init.method === "POST") {
        posted = true;
        return okEnvelope(response);
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    renderWithProviders(<AiChatLauncher />, { user: customer });
    await openAssistant();

    expect(await screen.findByText("Hello! What are you shopping for?")).toBeInTheDocument();
    const textarea = screen.getByLabelText("Message the shopping assistant");
    await user.type(textarea, "Any sweet fruit?{Enter}");

    expect(
      await screen.findByText("Try our seasonal mangoes."),
    ).toBeInTheDocument();
    const postCall = fetchMock.mock.calls.find(
      ([url, init]) => url === "/api/ai/chat" && (init as RequestInit).method === "POST",
    );
    expect(requestBody((postCall?.[1] ?? {}) as RequestInit)).toEqual({
      message: "Any sweet fruit?",
      history: [
        { role: "user", content: "Hi" },
        { role: "assistant", content: "Hello! What are you shopping for?" },
      ],
    });
    expect(textarea).toHaveValue("");
  });

  it("shows the explicit not-configured error when the assistant returns 503", async () => {
    const user = userEvent.setup();
    stubFetch((url, init) => {
      if (url === "/api/ai/conversations" && init.method === "GET") {
        return okEnvelope(makeAiConversationsResponse());
      }
      if (url === "/api/ai/chat" && init.method === "POST") {
        return errorEnvelope(503, "AI_NOT_CONFIGURED", "GEMINI_API_KEY is not configured.");
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    renderWithProviders(<AiChatLauncher />, { user: customer });
    await openAssistant();

    const textarea = await screen.findByLabelText("Message the shopping assistant");
    await user.type(textarea, "Find rice{Enter}");

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(
      "The shopping assistant isn't configured on this server yet. Add GEMINI_API_KEY on the server to enable it.",
    );
    expect(textarea).toHaveValue("Find rice");
    expect(
      screen.queryByRole("status", { name: "Shopping assistant is thinking" }),
    ).not.toBeInTheDocument();
  });

  it("handles the daily message limit by disabling the composer", async () => {
    const user = userEvent.setup();
    stubFetch((url, init) => {
      if (url === "/api/ai/conversations" && init.method === "GET") {
        return okEnvelope(
          makeAiConversationsResponse({ usage: makeAiUsage({ used: 29, remaining: 1 }) }),
        );
      }
      if (url === "/api/ai/chat" && init.method === "POST") {
        return errorEnvelope(
          429,
          "AI_DAILY_LIMIT_REACHED",
          "Daily assistant message limit reached.",
        );
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    renderWithProviders(<AiChatLauncher />, { user: customer });
    await openAssistant();

    const textarea = await screen.findByLabelText("Message the shopping assistant");
    await user.type(textarea, "One last question{Enter}");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "You've reached today's limit of shopping assistant messages. Please try again tomorrow.",
    );
    expect(textarea).toBeDisabled();
    expect(screen.getByRole("button", { name: "Send message" })).toBeDisabled();
  });

  it("shows a daily-limit status immediately when no messages remain", async () => {
    stubFetch((url, init) => {
      if (url === "/api/ai/conversations" && init.method === "GET") {
        return okEnvelope(
          makeAiConversationsResponse({ usage: makeAiUsage({ used: 30, remaining: 0 }) }),
        );
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    renderWithProviders(<AiChatLauncher />, { user: customer });
    const user = await openAssistant();

    expect(
      await screen.findByText(
        "You've used all of today's shopping assistant messages. Please try again tomorrow.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Message the shopping assistant")).toBeDisabled();
    expect(screen.getByText("0 of 30 messages left today")).toBeInTheDocument();
    await user.keyboard("{Escape}");
  });

  it("shows a retryable conversation load error", async () => {
    const user = userEvent.setup();
    let calls = 0;
    stubFetch((url, init) => {
      if (url === "/api/ai/conversations" && init.method === "GET") {
        calls += 1;
        if (calls === 1) {
          return errorEnvelope(500, "INTERNAL_ERROR", "Assistant database is down.");
        }
        return okEnvelope(makeAiConversationsResponse());
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    renderWithProviders(<AiChatLauncher />, { user: customer });
    await openAssistant();

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("We couldn't load your conversation.");
    expect(alert).toHaveTextContent("Assistant database is down.");

    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(
      await screen.findByRole("heading", { name: "Ask about products, prices & stock" }),
    ).toBeInTheDocument();
    expect(calls).toBe(2);
  });

  it("renders existing assistant history including product cards", async () => {
    const product = makeProduct({ slug: "himsagar-mangoes", name: "Himsagar Mangoes" });
    stubFetch((url, init) => {
      if (url === "/api/ai/conversations" && init.method === "GET") {
        return okEnvelope(
          makeAiConversationsResponse({
            conversations: [
              makeAiConversation({
                messages: [
                  {
                    role: "assistant",
                    content: "These mangoes are in stock.",
                    productIds: [product.id],
                    products: [product],
                    createdAt: "2026-12-30T08:00:00.000Z",
                  },
                ],
              }),
            ],
            usage: makeAiUsage({ used: 1, remaining: 29 }),
          }),
        );
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    renderWithProviders(<AiChatLauncher />, { user: customer });
    await openAssistant();

    expect(await screen.findByText("These mangoes are in stock.")).toBeInTheDocument();
    expect(
      document.querySelector('[data-ai-product-card="himsagar-mangoes"]'),
    ).not.toBeNull();
    expect(screen.getByRole("link", { name: "Himsagar Mangoes" })).toHaveAttribute(
      "href",
      "/products/himsagar-mangoes",
    );
  });
});
