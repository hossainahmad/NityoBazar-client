import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { PasswordChangeForm } from "@/features/profile/components/password-change-form";
import { makeProfile, makeUser } from "../../fixtures/phase5";
import {
  errorEnvelope,
  okEnvelope,
  requestBody,
  stubFetch,
  type FakeResponse,
} from "../../helpers/fetch";
import { renderWithProviders } from "../../helpers/render";

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

const nav = vi.hoisted(() => ({
  replace: vi.fn(),
  refresh: vi.fn(),
  push: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    replace: nav.replace,
    refresh: nav.refresh,
    push: nav.push,
    back: vi.fn(),
    forward: vi.fn(),
    prefetch: vi.fn(),
  }),
}));

const customer = makeUser();

async function fillPasswords(
  user: ReturnType<typeof userEvent.setup>,
  values: { current: string; next: string; confirm: string },
) {
  await user.type(screen.getByLabelText("Current password"), values.current);
  await user.type(screen.getByLabelText("New password"), values.next);
  await user.type(screen.getByLabelText("Confirm new password"), values.confirm);
}

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("PasswordChangeForm", () => {
  it("explains that Google accounts have no separate password", () => {
    renderWithProviders(<PasswordChangeForm profile={makeProfile({ provider: "google" })} />, {
      user: customer,
    });

    expect(screen.getByRole("heading", { name: "Password" })).toBeInTheDocument();
    expect(screen.getByText("Google sign-in account")).toBeInTheDocument();
    expect(
      screen.getByText(
        "You sign in with Google. Your NityoBazar account doesn't have a separate password to change — manage your sign-in with Google instead.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText("Current password")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Change password" })).not.toBeInTheDocument();
  });

  it("validates required fields and mismatched passwords without calling the API", async () => {
    const user = userEvent.setup();
    const fetchMock = stubFetch(() => errorEnvelope(500, "UNEXPECTED", "Should not be called"));
    renderWithProviders(<PasswordChangeForm profile={makeProfile()} />, { user: customer });

    await user.click(screen.getByRole("button", { name: "Change password" }));

    expect(await screen.findByText("Current password is required.")).toBeInTheDocument();
    expect(screen.getByText("Password must be at least 6 characters long.")).toBeInTheDocument();
    expect(screen.getByText("Please confirm your new password.")).toBeInTheDocument();

    await fillPasswords(user, { current: "OldPass1", next: "NewPass1", confirm: "Mismatch1" });
    await user.click(screen.getByRole("button", { name: "Change password" }));

    expect(await screen.findByText("Passwords do not match.")).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("shows a mapped alert for an incorrect current password", async () => {
    const user = userEvent.setup();
    const fetchMock = stubFetch((url, init) => {
      if (url === "/api/users/me/password" && init.method === "PATCH") {
        return errorEnvelope(400, "INVALID_CURRENT_PASSWORD", "Current password is incorrect.");
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });
    renderWithProviders(<PasswordChangeForm profile={makeProfile()} />, { user: customer });

    await fillPasswords(user, { current: "WrongOld1", next: "NewPass1", confirm: "NewPass1" });
    await user.click(screen.getByRole("button", { name: "Change password" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Your current password is incorrect.",
    );
    expect(requestBody(fetchMock.mock.calls[0]?.[1] as RequestInit)).toEqual({
      currentPassword: "WrongOld1",
      newPassword: "NewPass1",
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(toast.success).not.toHaveBeenCalled();
    expect(nav.replace).not.toHaveBeenCalled();
  });

  it("switches to a Google notice when the server reports PASSWORD_NOT_SET", async () => {
    const user = userEvent.setup();
    stubFetch(() => errorEnvelope(400, "PASSWORD_NOT_SET", "No password is set."));
    renderWithProviders(<PasswordChangeForm profile={makeProfile()} />, { user: customer });

    await fillPasswords(user, { current: "OldPass1", next: "NewPass1", confirm: "NewPass1" });
    await user.click(screen.getByRole("button", { name: "Change password" }));

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith(
        "This account signs in with Google and doesn't have a password to change.",
      );
    });
    expect(screen.getByText("Google sign-in account")).toBeInTheDocument();
    expect(
      screen.getByText(
        "This account signs in with Google and doesn't have a password to change.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText("Current password")).not.toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(toast.success).not.toHaveBeenCalled();
  });

  it("changes the password, signs out and redirects to login with a notice", async () => {
    const user = userEvent.setup();
    let logoutBody: unknown = null;
    const fetchMock = stubFetch((url, init): FakeResponse => {
      if (url === "/api/users/me/password" && init.method === "PATCH") {
        return okEnvelope({ passwordChanged: true });
      }
      if (url === "/api/auth/logout" && init.method === "POST") {
        logoutBody = requestBody(init);
        return okEnvelope({ loggedOut: true });
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });
    renderWithProviders(<PasswordChangeForm profile={makeProfile()} />, { user: customer });

    await fillPasswords(user, { current: "OldPass1", next: "NewPass1", confirm: "NewPass1" });
    await user.click(screen.getByRole("button", { name: "Change password" }));

    await waitFor(() => {
      expect(nav.replace).toHaveBeenCalledWith("/login?notice=password-changed");
    });
    expect(toast.success).toHaveBeenCalledWith("Password changed. Please sign in again.");
    expect(nav.refresh).toHaveBeenCalledTimes(1);
    expect(logoutBody).toEqual({});
    const passwordCall = fetchMock.mock.calls.find(
      ([url]) => url === "/api/users/me/password",
    );
    expect(requestBody(passwordCall![1] as RequestInit)).toEqual({
      currentPassword: "OldPass1",
      newPassword: "NewPass1",
    });
    expect(toast.error).not.toHaveBeenCalled();
  });
});
