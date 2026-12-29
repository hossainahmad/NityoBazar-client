import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ManagerProfileView } from "@/features/manager/components/manager-profile-view";
import { formatDate } from "@/lib/format";
import { makeManagerUser } from "../../fixtures/manager";
import { makeProfile } from "../../fixtures/phase5";
import { errorEnvelope, okEnvelope, stubFetch } from "../../helpers/fetch";
import { renderWithProviders } from "../../helpers/render";

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/manager/profile",
  useRouter: () => ({
    replace: vi.fn(),
    refresh: vi.fn(),
    push: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    prefetch: vi.fn(),
  }),
}));

const manager = makeManagerUser();

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("ManagerProfileView", () => {
  it("shows a loading placeholder while the profile loads", () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise(() => {})),
    );
    renderWithProviders(<ManagerProfileView />, { user: manager });

    expect(document.querySelector('[aria-label="Loading profile"]')).not.toBeNull();
  });

  it("directs expired sessions to login with a manager profile return path", async () => {
    stubFetch(() => errorEnvelope(401, "UNAUTHENTICATED", "Authentication required."));
    renderWithProviders(<ManagerProfileView />, { user: manager });

    expect(
      await screen.findByRole("heading", { name: "Please sign in to manage your profile." }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Your session has expired. Sign in again to update your manager details."),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Log in" })).toHaveAttribute(
      "href",
      "/login?next=%2Fmanager%2Fprofile",
    );
  });

  it("shows a retryable load error when the profile request fails", async () => {
    const user = userEvent.setup();
    let calls = 0;
    const profile = makeProfile({ role: "manager" });
    stubFetch((url) => {
      if (url === "/api/users/me") {
        calls += 1;
        if (calls === 1) {
          return errorEnvelope(500, "INTERNAL_ERROR", "Profile database is down.");
        }
        return okEnvelope({ user: profile });
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });
    renderWithProviders(<ManagerProfileView />, { user: manager });

    expect(
      await screen.findByRole("heading", { name: "We couldn't load your profile." }),
    ).toBeInTheDocument();
    expect(screen.getByText("Profile database is down.")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Try again" }));

    expect(
      await screen.findByRole("heading", { name: "Manager profile" }),
    ).toBeInTheDocument();
    expect(calls).toBe(2);
  });

  it("renders manager profile forms and summary without customer addresses", async () => {
    const profile = makeProfile({
      role: "manager",
      name: "Karim Manager",
      email: "manager@example.com",
      phone: "+8801711000100",
      photoUrl: "https://example.com/karim.jpg",
      addresses: [],
    });
    stubFetch(() => okEnvelope({ user: profile }));
    renderWithProviders(<ManagerProfileView />, { user: manager });

    expect(
      await screen.findByRole("heading", { name: "Manager profile" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Manage your manager account details, profile photo and password. Store and role assignments stay with administrators.",
      ),
    ).toBeInTheDocument();

    expect(screen.getByRole("heading", { name: "Profile details" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Password" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Delivery addresses" })).not.toBeInTheDocument();
    expect(screen.queryByText("No saved addresses yet.")).not.toBeInTheDocument();

    expect(screen.getByLabelText("Full name")).toHaveValue("Karim Manager");
    expect(screen.getByLabelText(/Phone number/)).toHaveValue("+8801711000100");
    expect(screen.getByLabelText("Current password")).toBeInTheDocument();

    const summary = within(screen.getByRole("complementary"));
    expect(summary.getByText("Karim Manager")).toBeInTheDocument();
    expect(summary.getByText("manager@example.com")).toBeInTheDocument();
    expect(summary.getByText("Store manager")).toBeInTheDocument();
    expect(summary.getByText("Email & password")).toBeInTheDocument();
    expect(summary.getByText("Phone").nextElementSibling).toHaveTextContent("+8801711000100");
    expect(summary.getByText("Member since").nextElementSibling).toHaveTextContent(
      formatDate(profile.createdAt),
    );
    expect(
      summary.getByText(
        /Store assignments, roles and your sign-in email are managed by NityoBazar administrators/,
      ),
    ).toBeInTheDocument();
    expect(summary.queryByText(/You sign in with Google/)).not.toBeInTheDocument();
    expect(summary.queryByText("Saved addresses")).not.toBeInTheDocument();

    expect(
      screen.getByText(
        /NityoBazar never shows your password\. Password changes sign out every device/,
      ),
    ).toBeInTheDocument();
  });

  it("shows the Google account note and hides password fields for Google managers", async () => {
    const profile = makeProfile({
      role: "manager",
      provider: "google",
      phone: null,
      photoUrl: null,
      addresses: [],
    });
    stubFetch(() => okEnvelope({ user: profile }));
    renderWithProviders(<ManagerProfileView />, { user: manager });

    expect(
      await screen.findByRole("heading", { name: "Manager profile" }),
    ).toBeInTheDocument();

    const summary = within(screen.getByRole("complementary"));
    expect(summary.getByText("Google sign-in")).toBeInTheDocument();
    expect(summary.getByText("Phone").nextElementSibling).toHaveTextContent("Not added");
    expect(
      summary.getByText(
        "You sign in with Google. Your NityoBazar profile details can still be updated here; password changes are managed through your Google account.",
      ),
    ).toBeInTheDocument();

    expect(screen.queryByLabelText("Current password")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("New password")).not.toBeInTheDocument();
    expect(screen.getByText("Google sign-in account")).toBeInTheDocument();
  });
});
