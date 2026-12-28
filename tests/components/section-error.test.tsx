import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { DataError, SectionError } from "@/features/catalogue/components/data-error";

const nav = vi.hoisted(() => ({
  refresh: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: nav.refresh }),
}));

beforeEach(() => {
  nav.refresh.mockReset();
});

describe("DataError", () => {
  it("renders an honest full-panel error with retry and a level-2 heading by default", async () => {
    const user = userEvent.setup();
    render(<DataError />);

    expect(screen.getByText("Connection interrupted")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 2, name: "We couldn't load this right now." }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "The NityoBazar catalogue is temporarily unavailable. Check your connection and try again.",
      ),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Try again" }));
    await waitFor(() => expect(nav.refresh).toHaveBeenCalledTimes(1));
  });

  it("supports page-level headings, custom copy, dark surfaces and custom retry labels", async () => {
    const user = userEvent.setup();
    const { container } = render(
      <DataError
        titleAs="h1"
        tone="dark"
        eyebrow="Product unavailable"
        title="We couldn't load this product."
        description="Please try again shortly."
      />,
    );

    expect(
      screen.getByRole("heading", { level: 1, name: "We couldn't load this product." }),
    ).toHaveClass("text-cream");
    expect(screen.getByText("Product unavailable")).toBeInTheDocument();
    expect(screen.getByText("Please try again shortly.")).toBeInTheDocument();
    expect(container.firstElementChild).toHaveClass("bg-forest-deep");

    await user.click(screen.getByRole("button", { name: "Try again" }));
    await waitFor(() => expect(nav.refresh).toHaveBeenCalledTimes(1));
  });
});

describe("SectionError", () => {
  it("renders a compact labelled group with a retry action", async () => {
    const user = userEvent.setup();
    render(<SectionError />);

    const group = screen.getByRole("group", { name: "We couldn't load this section." });
    expect(group).toHaveAttribute("aria-label", "We couldn't load this section.");
    expect(screen.getByText("We couldn't load this section.")).toBeInTheDocument();
    expect(
      screen.getByText("The latest catalogue data is temporarily unavailable. Please try again."),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Try again" }));
    await waitFor(() => expect(nav.refresh).toHaveBeenCalledTimes(1));
  });

  it("supports custom copy and dark surfaces", () => {
    const { container } = render(
      <SectionError
        tone="dark"
        title="We couldn't load special offers."
        description="The latest discounts are temporarily unavailable."
      />,
    );

    expect(
      screen.getByRole("group", { name: "We couldn't load special offers." }),
    ).toBeInTheDocument();
    expect(screen.getByText("The latest discounts are temporarily unavailable.")).toBeInTheDocument();
    expect(container.firstElementChild).toHaveClass("bg-cream/5");
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
  });
});
