import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { contrastRatio } from "@/lib/contrast";
import { metadata as designSystemMetadata } from "@/app/(public)/design-system/page";

// Vitest runs with the client workspace as cwd (jsdom environment rewrites import.meta.url).
const css = readFileSync(path.resolve(process.cwd(), "src/app/globals.css"), "utf8");

function readTokens(): Map<string, string> {
  const tokens = new Map<string, string>();
  for (const match of css.matchAll(/--color-([a-z-]+):\s*(#[0-9a-fA-F]{6});/g)) {
    tokens.set(match[1]!, match[2]!.toLowerCase());
  }
  return tokens;
}

const tokens = readTokens();

function token(name: string): string {
  const value = tokens.get(name);
  if (!value) throw new Error(`Missing design token --color-${name}`);
  return value;
}

/** Composites a translucent foreground hex over an opaque background hex. */
function blend(foreground: string, background: string, alpha: number): string {
  const channels = (hex: string) => [1, 3, 5].map((index) => Number.parseInt(hex.slice(index, index + 2), 16));
  const fg = channels(foreground);
  const bg = channels(background);
  return `#${fg
    .map((value, index) => Math.round(value * alpha + bg[index]! * (1 - alpha)).toString(16).padStart(2, "0"))
    .join("")}`;
}

describe("design tokens", () => {
  it("exposes the approved brand palette and semantic status colours", () => {
    expect(Object.fromEntries(tokens)).toEqual({
      cream: "#f7f8f4",
      "cream-deep": "#e9f0ea",
      paper: "#ffffff",
      forest: "#0b6b45",
      "forest-dark": "#075234",
      "forest-deep": "#052e1f",
      "forest-soft": "#e5f2ea",
      leaf: "#43a047",
      "leaf-deep": "#2b7a22",
      "leaf-soft": "#ecf8e7",
      gold: "#f97316",
      "gold-deep": "#c2410c",
      "gold-soft": "#fff1e5",
      ink: "#12241b",
      muted: "#4c6156",
      line: "#dde7df",
      "line-strong": "#c5d4ca",
      danger: "#b42318",
      "danger-soft": "#fdeceb",
      success: "#147a44",
      "success-soft": "#e6f6ec",
      warning: "#96560a",
      "warning-soft": "#fff3dd",
    });
  });

  it("keeps the four brand anchors exactly as specified", () => {
    expect(token("forest")).toBe("#0b6b45");
    expect(token("leaf")).toBe("#43a047");
    expect(token("gold")).toBe("#f97316");
    expect(token("cream")).toBe("#f7f8f4");
  });

  it("defines Plus Jakarta Sans, the type scale and layout tokens", () => {
    expect(css).toContain("--font-sans: var(--font-plus-jakarta)");
    for (const scale of [
      "--text-display:",
      "--text-title:",
      "--text-heading:",
      "--text-overline:",
      "--container-content: 76rem;",
      "--shadow-soft:",
      "--shadow-lift:",
    ]) {
      expect(css).toContain(scale);
    }
    expect(css).toContain(".container-page");
    expect(css).toContain(".skip-link");
    expect(css).toContain("prefers-reduced-motion: reduce");
  });
});

describe("WCAG contrast of approved text pairings", () => {
  const textPairs: ReadonlyArray<readonly [foreground: string, background: string]> = [
    ["ink", "cream"],
    ["ink", "paper"],
    ["muted", "cream"],
    ["muted", "paper"],
    ["forest", "cream"],
    ["forest", "paper"],
    ["forest", "leaf-soft"],
    ["forest", "forest-soft"],
    ["forest", "gold-soft"],
    ["forest", "cream-deep"],
    ["cream", "forest"],
    ["cream", "forest-deep"],
    ["cream", "forest-dark"],
    ["leaf-deep", "cream"],
    ["leaf-deep", "paper"],
    ["leaf-deep", "leaf-soft"],
    ["leaf-deep", "forest-soft"],
    ["leaf-deep", "cream-deep"],
    ["gold", "forest-deep"],
    ["forest-deep", "gold"],
    ["gold-deep", "cream"],
    ["gold-deep", "paper"],
    ["gold-deep", "gold-soft"],
    ["danger", "paper"],
    ["danger", "cream"],
    ["danger", "danger-soft"],
    ["success", "paper"],
    ["success", "cream"],
    ["success", "success-soft"],
    ["warning", "paper"],
    ["warning", "cream"],
    ["warning", "warning-soft"],
    ["forest-dark", "leaf-soft"],
  ];

  it.each(textPairs)("%s text on %s meets WCAG AA (≥ 4.5:1)", (foreground, background) => {
    const ratio = contrastRatio(token(foreground), token(background));
    expect(ratio).toBeGreaterThanOrEqual(4.5);
  });

  it("keeps translucent cream body copy legible on dark forest surfaces", () => {
    const overDeep = contrastRatio(blend(token("cream"), token("forest-deep"), 0.75), token("forest-deep"));
    const overForest = contrastRatio(blend(token("cream"), token("forest"), 0.8), token("forest"));
    expect(overDeep).toBeGreaterThanOrEqual(4.5);
    expect(overForest).toBeGreaterThanOrEqual(4.5);
  });

  it("reserves fresh green and gold fills for large text or decoration only", () => {
    // Raw leaf (#43A047) and gold (#F97316) fail normal-text contrast on light surfaces,
    // which is why the tokens exist as documented non-text accents.
    expect(contrastRatio(token("leaf"), token("cream"))).toBeLessThan(4.5);
    expect(contrastRatio(token("gold"), token("cream"))).toBeLessThan(4.5);
  });
});

describe("internal design-system route", () => {
  it("is excluded from search indexing", () => {
    expect(designSystemMetadata.robots).toEqual({ index: false, follow: false });
  });
});
