import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { GoogleSignInButton } from "@/features/auth/components/google-sign-in-button";
import { errorEnvelope, stubFetch } from "../../helpers/fetch";
import { renderWithProviders } from "../../helpers/render";

const authApi = vi.hoisted(() => ({ startGoogleAuth: vi.fn() }));

vi.mock("@/features/auth/auth-api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/features/auth/auth-api")>();
  return { ...actual, startGoogleAuth: authApi.startGoogleAuth };
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("GoogleSignInButton", () => {
  it("renders the default and custom labels", () => {
    renderWithProviders(<GoogleSignInButton />);
    expect(screen.getByRole("button", { name: "Continue with Google" })).toBeInTheDocument();
  });

  it("shows an explicit warning and stays on the page when Google is not configured", async () => {
    const user = userEvent.setup();
    const fetchMock = stubFetch((url, init) => {
      if (url === "/api/auth/google?next=%2Fcheckout" && init.method === "GET") {
        return errorEnvelope(503, "GOOGLE_OAUTH_NOT_CONFIGURED", "Google OAuth isn't configured.");
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    renderWithProviders(<GoogleSignInButton nextPath="/checkout" />);
    await user.click(screen.getByRole("button", { name: "Continue with Google" }));

    await waitFor(() => {
      expect(screen.getByRole("status")).toHaveTextContent(
        "Google sign-in isn't configured on this server yet.",
      );
    });
    expect(authApi.startGoogleAuth).not.toHaveBeenCalled();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/auth/google?next=%2Fcheckout",
      expect.objectContaining({ method: "GET", redirect: "manual" }),
    );
    expect(screen.getByRole("button", { name: "Continue with Google" })).toBeEnabled();
  });

  it("navigates to Google after a successful configured probe", async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({ type: "opaqueredirect", status: 0, ok: false })),
    );

    renderWithProviders(<GoogleSignInButton nextPath="/cart" label="Sign up with Google" />);
    await user.click(screen.getByRole("button", { name: "Sign up with Google" }));

    await waitFor(() => {
      expect(authApi.startGoogleAuth).toHaveBeenCalledWith("/cart");
    });
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("does not start when disabled", () => {
    renderWithProviders(<GoogleSignInButton disabled />);
    expect(screen.getByRole("button", { name: "Continue with Google" })).toBeDisabled();
  });
});
