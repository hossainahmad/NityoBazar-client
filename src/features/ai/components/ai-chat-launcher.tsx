"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Sparkles } from "lucide-react";
import { useState } from "react";

import { AiChatPanel } from "@/features/ai/components/ai-chat-panel";

/** Floating shopping assistant launcher mounted on public storefront pages. */
export function AiChatLauncher() {
  const [open, setOpen] = useState(false);

  return (
    <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
      <DialogPrimitive.Trigger asChild>
        <button
          type="button"
          aria-label="Ask Nityo, open shopping assistant"
          className="fixed bottom-4 right-4 z-40 inline-flex h-12 items-center gap-2 rounded-full border border-gold/50 bg-forest px-4 text-sm font-bold text-cream shadow-lift transition-[background-color,transform] duration-200 hover:-translate-y-0.5 hover:bg-forest-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-cream sm:bottom-6 sm:right-6"
        >
          <Sparkles className="size-4.5 text-gold" aria-hidden="true" />
          <span>Ask Nityo</span>
        </button>
      </DialogPrimitive.Trigger>
      <AiChatPanel onNavigate={() => setOpen(false)} />
    </DialogPrimitive.Root>
  );
}
