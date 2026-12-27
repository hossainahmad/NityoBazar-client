import { describe, expect, it } from "vitest";

import { cn } from "@/lib/utils";

describe("cn", () => {
  it("merges conditional classes and resolves conflicting Tailwind utilities", () => {
    expect(cn("px-4", false && "hidden", "px-6")).toBe("px-6");
    expect(cn("bg-forest text-cream", "bg-gold")).toBe("text-cream bg-gold");
  });

  it("keeps custom font-size tokens and text colours together", () => {
    // Regression: tailwind-merge treats unknown `text-*` classes as colours and
    // would otherwise drop `text-title` / `text-heading` when a colour is merged.
    expect(cn("text-title", "text-forest")).toBe("text-title text-forest");
    expect(cn("text-heading", "text-cream")).toBe("text-heading text-cream");
    expect(cn("mt-3 text-forest", "text-display")).toBe("mt-3 text-forest text-display");
    expect(cn("text-overline uppercase text-muted")).toBe("text-overline uppercase text-muted");
  });

  it("treats font-size tokens as conflicting with each other", () => {
    expect(cn("text-2xl", "text-overline")).toBe("text-overline");
    expect(cn("text-title", "text-heading")).toBe("text-heading");
    expect(cn("text-title", "text-[0.95rem]")).toBe("text-[0.95rem]");
  });
});
