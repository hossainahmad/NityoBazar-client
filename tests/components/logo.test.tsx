import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Logo } from "@/components/brand/logo";

/** next/image rewrites sources through the optimisation endpoint in tests. */
function decodedSrc(image: HTMLElement): string {
  return decodeURIComponent(image.getAttribute("src") ?? "");
}

describe("Logo", () => {
  it("renders the approved full-colour lockup with descriptive alt text", () => {
    render(<Logo />);
    const image = screen.getByRole("img", { name: /NityoBazar — Your Everyday Bazar/ });

    expect(decodedSrc(image)).toContain("/brand/nityobazar-logo.png");
    expect(image).toHaveAttribute("width", "1200");
    expect(image).toHaveAttribute("height", "300");
  });

  it("renders the reversed lockup for dark surfaces", () => {
    render(<Logo variant="light" />);
    const image = screen.getByRole("img", { name: /NityoBazar/ });

    expect(decodedSrc(image)).toContain("/brand/nityobazar-logo-light.png");
  });

  it("renders the compact mark and allows decorative usage", () => {
    const { container } = render(<Logo variant="mark" alt="" />);
    const image = container.querySelector("img");

    expect(image).not.toBeNull();
    expect(decodedSrc(image!)).toContain("/brand/nityobazar-mark.png");
    expect(image).toHaveAttribute("alt", "");
    expect(image).toHaveAttribute("width", "422");
    expect(image).toHaveAttribute("height", "387");
  });

  it("accepts a custom alt override", () => {
    render(<Logo alt="NityoBazar home" />);
    expect(screen.getByRole("img", { name: "NityoBazar home" })).toBeInTheDocument();
  });
});
