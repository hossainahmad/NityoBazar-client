import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

/**
 * tailwind-merge must know about the custom `--text-*` theme tokens, otherwise
 * it mistakes `text-title` / `text-heading` / `text-display` / `text-overline`
 * for text colours and drops them (or the colour) when both are merged.
 */
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [{ text: ["display", "title", "heading", "overline"] }],
    },
  },
});

/** Merges conditional and conflicting Tailwind classes (shadcn/ui convention). */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
