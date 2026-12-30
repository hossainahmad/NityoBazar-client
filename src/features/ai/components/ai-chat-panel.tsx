"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import {
  LoaderCircle,
  LogIn,
  RefreshCw,
  SendHorizonal,
  Sparkles,
  TriangleAlert,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { AiProductCard } from "@/features/ai/components/ai-product-card";
import { useAiConversations, useSendAiMessage } from "@/features/ai/use-ai";
import { apiErrorMessage, isApiErrorCode } from "@/lib/auth-errors";
import { buildLoginHref, ROUTES } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { useAuth } from "@/providers/auth-provider";
import { AI_MESSAGE_MAX_LENGTH, AI_SUGGESTED_PROMPTS } from "@/types/ai";

type AiChatPanelProps = {
  /** Called before navigating to a product so the dialog can close itself. */
  onNavigate?: () => void;
};

const PANEL_CONTENT_CLASSES =
  "fixed inset-0 z-50 flex flex-col bg-paper focus:outline-none sm:inset-auto sm:bottom-6 sm:right-6 sm:h-[min(40rem,calc(100dvh-3rem))] sm:w-[27rem] sm:overflow-hidden sm:rounded-3xl sm:border sm:border-line sm:shadow-lift";

/** Shopping assistant dialog content: guest sign-in CTA or authenticated chat. */
export function AiChatPanel({ onNavigate }: AiChatPanelProps) {
  const { user, status, isAuthenticated } = useAuth();
  const pathname = usePathname();
  const conversationsQuery = useAiConversations();
  const sendMessageMutation = useSendAiMessage();

  const [input, setInput] = useState("");
  const [pendingMessage, setPendingMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [limitReached, setLimitReached] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const conversations = conversationsQuery.data?.conversations ?? [];
  const messages = conversations[0]?.messages ?? [];
  const usage = conversationsQuery.data?.usage;
  const dailyLimitReached = limitReached || (usage !== undefined && usage.remaining <= 0);
  const sending = sendMessageMutation.isPending || pendingMessage !== null;

  useEffect(() => {
    const node = scrollRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [messages.length, pendingMessage, errorMessage, conversationsQuery.isPending]);

  async function sendMessage(raw: string) {
    const message = raw.trim();
    if (!message || sending || dailyLimitReached) return;

    if (message.length > AI_MESSAGE_MAX_LENGTH) {
      setErrorMessage(
        `Messages must be at most ${AI_MESSAGE_MAX_LENGTH.toLocaleString("en-US")} characters.`,
      );
      return;
    }

    setErrorMessage(null);
    setPendingMessage(message);
    setInput("");

    const history = messages.slice(-10).map(({ role, content }) => ({ role, content }));

    try {
      await sendMessageMutation.mutateAsync({ message, history });
      setPendingMessage(null);
    } catch (error) {
      setPendingMessage(null);
      setInput((current) => (current === "" ? message : current));
      if (isApiErrorCode(error, "AI_DAILY_LIMIT_REACHED")) {
        setLimitReached(true);
      }
      setErrorMessage(
        apiErrorMessage(error, "The shopping assistant couldn't answer that. Please try again."),
      );
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendMessage(input);
  }

  const signInHref = buildLoginHref(pathname || ROUTES.home);
  const composerDisabled =
    sending ||
    dailyLimitReached ||
    conversationsQuery.isPending ||
    status === "loading";

  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="nb-overlay fixed inset-0 z-50 bg-forest-deep/45 backdrop-blur-[2px]" />
      <DialogPrimitive.Content className={PANEL_CONTENT_CLASSES}>
        <header className="flex items-start justify-between gap-3 border-b border-line bg-forest px-4 py-3.5 text-cream sm:rounded-t-3xl">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-gold text-forest-deep">
              <Sparkles className="size-4.5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <DialogPrimitive.Title className="text-base font-bold tracking-[-0.02em] text-cream">
                Nityo shopping assistant
              </DialogPrimitive.Title>
              <DialogPrimitive.Description className="mt-0.5 text-xs leading-relaxed text-cream/80">
                Suggestions from the live NityoBazar catalogue.
              </DialogPrimitive.Description>
            </div>
          </div>
          <DialogPrimitive.Close
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-full text-cream transition-colors hover:bg-cream/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
            aria-label="Close shopping assistant"
          >
            <X className="size-4.5" aria-hidden="true" />
          </DialogPrimitive.Close>
        </header>

        {!isAuthenticated ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 overflow-y-auto px-6 py-10 text-center">
            <span className="inline-flex size-14 items-center justify-center rounded-2xl bg-leaf-soft text-forest">
              <LogIn className="size-6" aria-hidden="true" />
            </span>
            <div className="max-w-xs space-y-2">
              <h2 className="text-lg font-bold tracking-[-0.02em] text-forest">
                Sign in to chat with Nityo
              </h2>
              <p className="text-sm leading-relaxed text-muted">
                Get product ideas, prices and stock answers from the live catalogue. Your
                conversation stays private to your account.
              </p>
            </div>
            <Button asChild onClick={onNavigate}>
              <Link href={signInHref}>
                <LogIn aria-hidden="true" />
                Sign in to chat
              </Link>
            </Button>
          </div>
        ) : (
          <>
            <div
              ref={scrollRef}
              role="log"
              aria-label="Shopping assistant conversation"
              aria-live="polite"
              aria-relevant="additions text"
              className="flex-1 space-y-4 overflow-y-auto px-4 py-4"
            >
              {conversationsQuery.isPending ? (
                <div className="space-y-3" aria-busy="true" aria-label="Loading conversation">
                  <div className="ml-auto h-10 w-2/3 animate-pulse rounded-2xl bg-cream-deep" />
                  <div className="h-16 w-4/5 animate-pulse rounded-2xl bg-cream-deep" />
                  <div className="h-16 w-3/4 animate-pulse rounded-2xl bg-cream-deep" />
                </div>
              ) : conversationsQuery.isError && messages.length === 0 ? (
                <div
                  role="alert"
                  className="rounded-2xl border border-danger/25 bg-danger-soft px-4 py-4 text-sm text-danger"
                >
                  <p className="font-semibold">We couldn&apos;t load your conversation.</p>
                  <p className="mt-1 leading-relaxed">
                    {apiErrorMessage(
                      conversationsQuery.error,
                      "The shopping assistant is temporarily unavailable. Please try again.",
                    )}
                  </p>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    className="mt-3"
                    onClick={() => void conversationsQuery.refetch()}
                  >
                    <RefreshCw aria-hidden="true" />
                    Try again
                  </Button>
                </div>
              ) : (
                <>
                  {messages.length === 0 && !pendingMessage ? (
                    <div className="rounded-2xl border border-dashed border-line-strong bg-cream/60 px-4 py-5 text-center">
                      <span className="mx-auto inline-flex size-11 items-center justify-center rounded-2xl bg-gold-soft text-gold-deep">
                        <Sparkles className="size-5" aria-hidden="true" />
                      </span>
                      <h2 className="mt-3 text-base font-bold tracking-[-0.015em] text-forest">
                        Ask about products, prices &amp; stock
                      </h2>
                      <p className="mx-auto mt-1 max-w-xs text-sm leading-relaxed text-muted">
                        I only suggest in-stock items from active NityoBazar stores and
                        categories. Never invent a price or stock level.
                      </p>
                      <div className="mt-4 flex flex-col gap-2">
                        {AI_SUGGESTED_PROMPTS.map((prompt) => (
                          <button
                            key={prompt}
                            type="button"
                            disabled={sending || dailyLimitReached}
                            onClick={() => void sendMessage(prompt)}
                            className="rounded-xl border border-line bg-paper px-3 py-2.5 text-left text-sm font-medium text-forest shadow-soft transition-colors hover:border-forest/25 hover:bg-leaf-soft/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold disabled:cursor-not-allowed disabled:opacity-55"
                          >
                            {prompt}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  <ol className="space-y-3">
                    {messages.map((message, index) => {
                      const isUser = message.role === "user";
                      return (
                        <li
                          key={`${message.createdAt}-${message.role}-${index}`}
                          className={cn(
                            "flex min-w-0",
                            isUser ? "justify-end" : "items-start gap-2",
                          )}
                        >
                          {!isUser ? (
                            <span
                              className="mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-forest text-gold"
                              aria-hidden="true"
                            >
                              <Sparkles className="size-3.5" />
                            </span>
                          ) : null}
                          <div
                            className={cn(
                              "min-w-0",
                              isUser ? "max-w-[85%]" : "flex-1 space-y-2",
                            )}
                          >
                            <div
                              className={cn(
                                "whitespace-pre-wrap break-words px-3.5 py-2.5 text-sm leading-relaxed",
                                isUser
                                  ? "rounded-2xl rounded-br-sm bg-forest text-cream"
                                  : "rounded-2xl rounded-tl-sm border border-line bg-cream/70 text-ink",
                              )}
                            >
                              {message.content}
                            </div>
                            {!isUser && message.products.length > 0 ? (
                              <div className="space-y-2">
                                {message.products.map((product) => (
                                  <AiProductCard
                                    key={product.id}
                                    product={product}
                                    onNavigate={onNavigate}
                                  />
                                ))}
                              </div>
                            ) : null}
                          </div>
                        </li>
                      );
                    })}

                    {pendingMessage ? (
                      <>
                        <li className="flex justify-end">
                          <p className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-br-sm bg-forest px-3.5 py-2.5 text-sm leading-relaxed text-cream">
                            {pendingMessage}
                          </p>
                        </li>
                        <li className="flex items-start gap-2">
                          <span
                            className="mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-forest text-gold"
                            aria-hidden="true"
                          >
                            <Sparkles className="size-3.5" />
                          </span>
                          <div
                            role="status"
                            aria-label="Shopping assistant is thinking"
                            className="inline-flex items-center gap-2 rounded-2xl rounded-tl-sm border border-line bg-cream/70 px-3.5 py-2.5 text-sm text-muted"
                          >
                            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
                            Checking the catalogue…
                          </div>
                        </li>
                      </>
                    ) : null}
                  </ol>
                </>
              )}
            </div>

            <form
              onSubmit={handleSubmit}
              className="border-t border-line bg-paper px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 sm:rounded-b-3xl"
            >
              {errorMessage ? (
                <div
                  role="alert"
                  className="mb-2.5 flex items-start gap-2 rounded-xl border border-danger/25 bg-danger-soft px-3 py-2.5 text-xs leading-relaxed text-danger"
                >
                  <TriangleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                  <p>{errorMessage}</p>
                </div>
              ) : null}

              {dailyLimitReached && !errorMessage ? (
                <p
                  role="status"
                  className="mb-2.5 rounded-xl border border-warning/25 bg-warning-soft px-3 py-2.5 text-xs leading-relaxed text-warning"
                >
                  You&apos;ve used all of today&apos;s shopping assistant messages. Please try
                  again tomorrow.
                </p>
              ) : null}

              <div className="flex items-end gap-2">
                <label htmlFor="ai-chat-message" className="sr-only">
                  Message the shopping assistant
                </label>
                <Textarea
                  id="ai-chat-message"
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && !event.shiftKey) {
                      event.preventDefault();
                      void sendMessage(input);
                    }
                  }}
                  placeholder="Ask about products, prices or stock…"
                  maxLength={AI_MESSAGE_MAX_LENGTH}
                  rows={2}
                  disabled={composerDisabled}
                  className="min-h-11 max-h-32 flex-1 resize-none py-2.5 text-sm"
                  aria-describedby="ai-chat-help"
                />
                <Button
                  type="submit"
                  size="icon"
                  loading={sending}
                  disabled={composerDisabled || input.trim().length === 0}
                  aria-label="Send message"
                >
                  {sending ? null : <SendHorizonal aria-hidden="true" />}
                </Button>
              </div>

              <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[0.7rem] leading-relaxed text-muted">
                <span id="ai-chat-help">
                  Enter to send · Shift+Enter for a new line
                </span>
                {usage ? (
                  <span aria-live="polite">
                    {usage.remaining} of {usage.limit} messages left today
                  </span>
                ) : (
                  <span>{user?.name ? `Signed in as ${user.name}` : ""}</span>
                )}
              </div>
            </form>
          </>
        )}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}
