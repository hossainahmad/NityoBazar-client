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
      cream: "#f4f5eb",
      "cream-deep": "#e8eadb",
      paper: "#fdfdf9",
      forest: "#174b32",
      "forest-dark": "#113826",
      "forest-deep": "#0b261a",
      "forest-soft": "#e4ede4",
      leaf: "#69a96b",
      "leaf-deep": "#357041",
      "leaf-soft": "#e7f2e4",
      gold: "#f2b84b",
      "gold-deep": "#855607",
      "gold-soft": "#fcf0d8",
      ink: "#13231b",
      muted: "#4e5f54",
      line: "#d9dec9",
      "line-strong": "#c3cab3",
      danger: "#b42318",
      "danger-soft": "#fdecea",
      success: "#1b7a4b",
      "success-soft": "#e4f4eb",
      warning: "#8a5a0a",
      "warning-soft": "#fdf3dd",
    });
  });

  it("keeps the four brand anchors exactly as specified", () => {
    expect(token("forest")).toBe("#174b32");
    expect(token("leaf")).toBe("#69a96b");
    expect(token("gold")).toBe("#f2b84b");
    expect(token("cream")).toBe("#f4f5eb");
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
    ["gold", "forest"],
    ["forest-deep", "gold"],
    ["forest", "gold"],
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
    // Raw leaf (#69A96B) and gold (#F2B84B) fail normal-text contrast on light surfaces,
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
