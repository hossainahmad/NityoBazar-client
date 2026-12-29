import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import ErrorPage from "@/app/error";
import NotFound from "@/app/not-found";
import RootLoading from "@/app/loading";
import { renderWithProviders } from "../helpers/render";

vi.mock("next/navigation", () => ({
  usePathname: () => "/broken",
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    prefetch: vi.fn(),
  }),
}));

function renderWithAuth(ui: React.ReactElement) {
  return renderWithProviders(ui, { user: null });
}

describe("RootLoading", () => {
  it("announces a branded loading state to assistive technology", () => {
    render(<RootLoading />);

    const status = screen.getByRole("status");
    expect(status).toHaveAttribute("aria-live", "polite");
    expect(screen.getByText("Preparing your bazar…")).toBeInTheDocument();
    expect(screen.getByText("Loading NityoBazar")).toHaveClass("sr-only");
  });
});

describe("ErrorPage", () => {
  let consoleError: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    consoleError.mockRestore();
  });

  it("explains the failure, logs it and retries on demand", async () => {
    const user = userEvent.setup();
    const retry = vi.fn();
    const error = new Error("Boom");
    renderWithAuth(<ErrorPage error={error} retry={retry} />);

    expect(screen.getByRole("heading", { level: 1, name: "We dropped a basket." })).toBeInTheDocument();
    expect(screen.getByRole("banner")).toBeInTheDocument();
    expect(screen.getByRole("contentinfo")).toBeInTheDocument();
    expect(consoleError).toHaveBeenCalledWith("Unexpected application error:", error);

    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(retry).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("link", { name: "Back to home" })).toHaveAttribute("href", "/");
  });
});

describe("NotFound", () => {
  it("renders the branded 404 page with header, footer and working links", () => {
    renderWithAuth(<NotFound />);

    expect(screen.getByRole("heading", { level: 1, name: "This aisle doesn't exist." })).toBeInTheDocument();
    expect(screen.getByText("Error 404")).toBeInTheDocument();
    expect(screen.getByRole("banner")).toBeInTheDocument();
    expect(screen.getByRole("contentinfo")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to home" })).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: "Visit the shop" })).toHaveAttribute("href", "/shop");
  });
});
