import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ForgotPasswordForm } from "@/features/auth/components/forgot-password-form";
import { errorEnvelope, okEnvelope, requestBody, stubFetch } from "../../helpers/fetch";
import { renderWithProviders } from "../../helpers/render";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("ForgotPasswordForm", () => {
  it("renders the reset request form with a back-to-login link", () => {
    renderWithProviders(<ForgotPasswordForm />);

    expect(screen.getByRole("heading", { name: "Reset your password" })).toBeInTheDocument();
    expect(screen.getByLabelText("Email address")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to login" })).toHaveAttribute("href", "/login");
  });

  it("validates the email before sending", async () => {
    const user = userEvent.setup();
    const fetchMock = stubFetch(() => errorEnvelope(500, "UNEXPECTED", "Should not be called"));
    renderWithProviders(<ForgotPasswordForm />);

    await user.click(screen.getByRole("button", { name: "Send reset link" }));
    expect(await screen.findByText("Email is required.")).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("shows the generic success panel and lets the user try another email", async () => {
    const user = userEvent.setup();
    const fetchMock = stubFetch((url, init) => {
      if (url === "/api/auth/forgot-password" && init.method === "POST") {
        return okEnvelope({
          message: "If an account exists for that email, we have sent reset instructions.",
        });
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });
    renderWithProviders(<ForgotPasswordForm />);

    await user.type(screen.getByLabelText("Email address"), " Ayesha@Example.com ");
    await user.click(screen.getByRole("button", { name: "Send reset link" }));

    expect(
      await screen.findByRole("heading", { name: "Password reset instructions sent." }),
    ).toBeInTheDocument();
    expect(screen.getByText(/expires in 30 minutes/)).toBeInTheDocument();
    expect(
      screen.getByText("If an account exists for that email, we have sent reset instructions."),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to login" })).toHaveAttribute("href", "/login");

    const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(requestBody(init)).toEqual({ email: "ayesha@example.com" });

    await user.click(screen.getByRole("button", { name: "Use a different email" }));
    expect(screen.getByRole("heading", { name: "Reset your password" })).toBeInTheDocument();
    expect(
      (screen.getByLabelText("Email address") as HTMLInputElement).value,
    ).toContain("Ayesha@Example.com");
  });

  it("surfaces the EMAIL_NOT_CONFIGURED blocked path explicitly", async () => {
    const user = userEvent.setup();
    stubFetch(() =>
      errorEnvelope(503, "EMAIL_NOT_CONFIGURED", "Email delivery isn't configured."),
    );
    renderWithProviders(<ForgotPasswordForm />);

    await user.type(screen.getByLabelText("Email address"), "ayesha@example.com");
    await user.click(screen.getByRole("button", { name: "Send reset link" }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Password reset email delivery isn't configured on this server yet. Please contact support.",
      );
    });
    expect(
      screen.queryByRole("heading", { name: "Password reset instructions sent." }),
    ).not.toBeInTheDocument();
  });
});
