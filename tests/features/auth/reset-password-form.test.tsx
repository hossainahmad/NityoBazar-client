import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ResetPasswordForm } from "@/features/auth/components/reset-password-form";
import { errorEnvelope, okEnvelope, requestBody, stubFetch } from "../../helpers/fetch";
import { renderWithProviders } from "../../helpers/render";

const nav = vi.hoisted(() => ({
  params: new URLSearchParams(),
}));

vi.mock("next/navigation", () => ({
  useSearchParams: () => nav.params,
}));

beforeEach(() => {
  nav.params = new URLSearchParams();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("ResetPasswordForm", () => {
  it("shows an invalid-link panel when the token is missing", () => {
    renderWithProviders(<ResetPasswordForm />);

    expect(
      screen.getByRole("heading", { name: "This reset link is invalid or has expired." }),
    ).toBeInTheDocument();
    expect(screen.getByText("The link is missing its reset token.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Request a new reset link" })).toHaveAttribute(
      "href",
      "/forgot-password",
    );
    expect(screen.getByRole("link", { name: "Back to login" })).toHaveAttribute("href", "/login");
  });

  it("renders the new-password form when a token is present", () => {
    nav.params = new URLSearchParams("token=abc123");
    renderWithProviders(<ResetPasswordForm />);

    expect(screen.getByRole("heading", { name: "Choose a new password" })).toBeInTheDocument();
    expect(screen.getByLabelText("New password")).toBeInTheDocument();
    expect(screen.getByLabelText("Confirm new password")).toBeInTheDocument();
  });

  it("validates the new password and confirmation", async () => {
    const user = userEvent.setup();
    nav.params = new URLSearchParams("token=abc123");
    const fetchMock = stubFetch(() => errorEnvelope(500, "UNEXPECTED", "Should not be called"));
    renderWithProviders(<ResetPasswordForm />);

    await user.click(screen.getByRole("button", { name: "Reset password" }));
    expect(await screen.findByText("Please confirm your new password.")).toBeInTheDocument();

    await user.type(screen.getByLabelText("New password"), "NewSecret1");
    await user.type(screen.getByLabelText("Confirm new password"), "Different1");
    await user.click(screen.getByRole("button", { name: "Reset password" }));
    expect(await screen.findByText("Passwords do not match.")).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("submits the token and new password, then shows the completion panel", async () => {
    const user = userEvent.setup();
    nav.params = new URLSearchParams("token=abc123");
    const fetchMock = stubFetch((url, init) => {
      if (url === "/api/auth/reset-password" && init.method === "POST") {
        return okEnvelope({ reset: true });
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });
    renderWithProviders(<ResetPasswordForm />);

    await user.type(screen.getByLabelText("New password"), "NewSecret1");
    await user.type(screen.getByLabelText("Confirm new password"), "NewSecret1");
    await user.click(screen.getByRole("button", { name: "Reset password" }));

    expect(
      await screen.findByRole("heading", { name: "Your password has been reset." }),
    ).toBeInTheDocument();
    const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(requestBody(init)).toEqual({ token: "abc123", newPassword: "NewSecret1" });
    expect(
      screen.getByRole("link", { name: "Log in with your new password" }),
    ).toHaveAttribute("href", "/login?notice=password-changed");
    expect(screen.getByRole("link", { name: "Back to login" })).toHaveAttribute("href", "/login");
  });

  it("switches to the invalid-link panel for INVALID_RESET_TOKEN", async () => {
    const user = userEvent.setup();
    nav.params = new URLSearchParams("token=expired-token");
    stubFetch(() => errorEnvelope(400, "INVALID_RESET_TOKEN", "Token is invalid or expired."));
    renderWithProviders(<ResetPasswordForm />);

    await user.type(screen.getByLabelText("New password"), "NewSecret1");
    await user.type(screen.getByLabelText("Confirm new password"), "NewSecret1");
    await user.click(screen.getByRole("button", { name: "Reset password" }));

    expect(
      await screen.findByRole("heading", { name: "This reset link is invalid or has expired." }),
    ).toBeInTheDocument();
    expect(screen.getByText(/couldn't verify this reset token/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Request a new reset link" })).toHaveAttribute(
      "href",
      "/forgot-password",
    );
  });

  it("shows mapped errors for other failures without leaving the form", async () => {
    const user = userEvent.setup();
    nav.params = new URLSearchParams("token=abc123");
    stubFetch(() => errorEnvelope(429, "RATE_LIMITED", "Too many attempts."));
    renderWithProviders(<ResetPasswordForm />);

    await user.type(screen.getByLabelText("New password"), "NewSecret1");
    await user.type(screen.getByLabelText("Confirm new password"), "NewSecret1");
    await user.click(screen.getByRole("button", { name: "Reset password" }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Too many requests. Please wait a moment and try again.",
      );
    });
    expect(screen.getByRole("heading", { name: "Choose a new password" })).toBeInTheDocument();
  });
});
