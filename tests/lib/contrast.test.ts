import { describe, expect, it } from "vitest";

import { contrastRatio, formatContrastRatio, relativeLuminance } from "@/lib/contrast";

describe("relativeLuminance", () => {
  it("computes WCAG luminance for black, white and mid tones", () => {
    expect(relativeLuminance("#000000")).toBe(0);
    expect(relativeLuminance("#ffffff")).toBeCloseTo(1, 5);
    expect(relativeLuminance("#808080")).toBeCloseTo(0.2159, 3);
    expect(relativeLuminance("#fff")).toBeCloseTo(1, 5);
  });

  it("rejects malformed hex colours", () => {
    expect(() => relativeLuminance("#12")).toThrow(/Invalid hex colour/);
    expect(() => relativeLuminance("not-a-colour")).toThrow(/Invalid hex colour/);
  });
});

describe("contrastRatio", () => {
  it("returns 21:1 for black on white regardless of order", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(contrastRatio("#ffffff", "#000000")).toBeCloseTo(21, 5);
  });

  it("returns 1:1 for identical colours", () => {
    expect(contrastRatio("#174b32", "#174b32")).toBeCloseTo(1, 5);
  });

  it("formats ratios with two decimals", () => {
    expect(formatContrastRatio(contrastRatio("#174b32", "#f4f5eb"))).toBe("9.15:1");
  });
});
