import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { HomeHero } from "@/components/marketing/home-hero";

function mockMatchMedia(reducedMotion: boolean) {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: query === "(prefers-reduced-motion: reduce)" ? reducedMotion : false,
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })) as unknown as typeof window.matchMedia;
}

function slide(label: string) {
  // Inactive slides are aria-hidden (so their computed accessible name is empty);
  // match the explicit aria-label instead.
  const node = screen
    .getAllByRole("group", { hidden: true })
    .find((element) => element.getAttribute("aria-label") === label);
  if (!node) throw new Error(`Slide not found: ${label}`);
  return node;
}

const SLIDE_1 = "Slide 1 of 3: Your everyday bazar";
const SLIDE_2 = "Slide 2 of 3: Fresh from your neighbourhood";
const SLIDE_3 = "Slide 3 of 3: Special offers";

describe("HomeHero slider", () => {
  beforeEach(() => {
    mockMatchMedia(false);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("renders three promotion slides with only the first exposed to assistive tech", () => {
    render(<HomeHero />);

    const region = screen.getByRole("region", { name: "Promotions" });
    expect(region).toHaveAttribute("aria-roledescription", "carousel");

    const first = slide(SLIDE_1);
    const second = slide(SLIDE_2);
    const third = slide(SLIDE_3);

    expect(first).toHaveAttribute("aria-roledescription", "slide");
    expect(first).toHaveAttribute("aria-hidden", "false");
    expect(first).not.toHaveAttribute("inert");
    expect(second).toHaveAttribute("aria-hidden", "true");
    expect(second).toHaveAttribute("inert");
    expect(third).toHaveAttribute("aria-hidden", "true");
    expect(third).toHaveAttribute("inert");

    expect(
      screen.getByRole("heading", { level: 1, name: /Your everyday bazar,\s*made effortless\./ }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Start shopping" })).toHaveAttribute("href", "/shop");
    expect(screen.getByRole("link", { name: "Why NityoBazar" })).toHaveAttribute(
      "href",
      "#why-nityobazar",
    );

    // Inactive slides are hidden, so their headings and links are not in the a11y tree.
    expect(screen.queryByRole("link", { name: "See special offers" })).not.toBeInTheDocument();
  });

  it("moves between slides with the next, previous and dot controls", () => {
    render(<HomeHero />);

    const next = screen.getByRole("button", { name: "Next slide" });
    const previous = screen.getByRole("button", { name: "Previous slide" });
    const dot1 = screen.getByRole("button", { name: "Show slide 1: Your everyday bazar" });
    const dot2 = screen.getByRole("button", {
      name: "Show slide 2: Fresh from your neighbourhood",
    });
    const dot3 = screen.getByRole("button", { name: "Show slide 3: Special offers" });

    expect(dot1).toHaveAttribute("aria-current", "true");
    expect(dot2).not.toHaveAttribute("aria-current");

    fireEvent.click(next);
    expect(dot2).toHaveAttribute("aria-current", "true");
    expect(dot1).not.toHaveAttribute("aria-current");
    expect(slide(SLIDE_2)).toHaveAttribute("aria-hidden", "false");
    expect(slide(SLIDE_1)).toHaveAttribute("inert");
    expect(screen.getByRole("link", { name: "Shop fresh produce" })).toHaveAttribute(
      "href",
      "/shop?category=fresh-vegetables",
    );

    fireEvent.click(dot3);
    expect(dot3).toHaveAttribute("aria-current", "true");
    expect(screen.getByRole("link", { name: "See special offers" })).toHaveAttribute(
      "href",
      "/shop?discounted=1",
    );
    expect(screen.queryByRole("heading", { level: 1 })).not.toBeInTheDocument();

    fireEvent.click(next);
    // Wraps back to the first slide.
    expect(dot1).toHaveAttribute("aria-current", "true");

    fireEvent.click(previous);
    // Wraps backwards to the last slide.
    expect(dot3).toHaveAttribute("aria-current", "true");

    fireEvent.click(dot1);
    expect(dot1).toHaveAttribute("aria-current", "true");
  });

  it("advances automatically every seven seconds and can be paused", () => {
    vi.useFakeTimers();
    render(<HomeHero />);

    const dot1 = screen.getByRole("button", { name: "Show slide 1: Your everyday bazar" });
    const dot2 = screen.getByRole("button", {
      name: "Show slide 2: Fresh from your neighbourhood",
    });
    const pause = screen.getByRole("button", { name: "Pause promotions slideshow" });
    expect(pause).toHaveAttribute("aria-pressed", "false");

    act(() => {
      vi.advanceTimersByTime(6999);
    });
    expect(dot1).toHaveAttribute("aria-current", "true");

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(dot2).toHaveAttribute("aria-current", "true");

    fireEvent.click(pause);
    const play = screen.getByRole("button", { name: "Play promotions slideshow" });
    expect(play).toHaveAttribute("aria-pressed", "true");

    act(() => {
      vi.advanceTimersByTime(21_000);
    });
    expect(dot2).toHaveAttribute("aria-current", "true");

    fireEvent.click(play);
    expect(screen.getByRole("button", { name: "Pause promotions slideshow" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    act(() => {
      vi.advanceTimersByTime(7000);
    });
    expect(
      screen.getByRole("button", { name: "Show slide 3: Special offers" }),
    ).toHaveAttribute("aria-current", "true");
  });

  it("pauses autoplay while the pointer or keyboard focus is inside the carousel", () => {
    vi.useFakeTimers();
    render(<HomeHero />);

    const region = screen.getByRole("region", { name: "Promotions" });
    const dot1 = screen.getByRole("button", { name: "Show slide 1: Your everyday bazar" });

    fireEvent.mouseEnter(region);
    act(() => {
      vi.advanceTimersByTime(14_000);
    });
    expect(dot1).toHaveAttribute("aria-current", "true");

    fireEvent.mouseLeave(region);
    act(() => {
      vi.advanceTimersByTime(7000);
    });
    expect(dot1).not.toHaveAttribute("aria-current");

    fireEvent.focus(region);
    const current = screen.getByRole("button", { name: /^Show slide 2:/ });
    act(() => {
      vi.advanceTimersByTime(14_000);
    });
    expect(current).toHaveAttribute("aria-current", "true");

    fireEvent.blur(region, { relatedTarget: document.body });
    act(() => {
      vi.advanceTimersByTime(7000);
    });
    expect(current).not.toHaveAttribute("aria-current");
  });

  it("disables autoplay and hides the pause control when reduced motion is preferred", () => {
    mockMatchMedia(true);
    vi.useFakeTimers();
    render(<HomeHero />);

    const dot1 = screen.getByRole("button", { name: "Show slide 1: Your everyday bazar" });
    expect(
      screen.queryByRole("button", { name: /promotions slideshow/i }),
    ).not.toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(21_000);
    });
    expect(dot1).toHaveAttribute("aria-current", "true");

    // Manual controls still work without autoplay.
    fireEvent.click(screen.getByRole("button", { name: "Next slide" }));
    expect(screen.getByRole("button", { name: /^Show slide 2:/ })).toHaveAttribute(
      "aria-current",
      "true",
    );
  });
});
