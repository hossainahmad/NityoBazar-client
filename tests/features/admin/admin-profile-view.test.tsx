import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AdminProfileView } from "@/features/admin/components/admin-profile-view";
import { formatDate } from "@/lib/format";
import { makeAdminUser } from "../../fixtures/admin";
import { makeProfile } from "../../fixtures/phase5";
import { errorEnvelope, okEnvelope, stubFetch } from "../../helpers/fetch";
import { renderWithProviders } from "../../helpers/render";

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/admin/profile",
  useRouter: () => ({
    replace: vi.fn(),
    refresh: vi.fn(),
    push: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    prefetch: vi.fn(),
  }),
}));

const admin = makeAdminUser();

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("AdminProfileView", () => {
  it("shows a loading placeholder while the profile loads", () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise(() => {})),
    );
    renderWithProviders(<AdminProfileView />, { user: admin });

    expect(document.querySelector('[aria-label="Loading profile"]')).not.toBeNull();
  });

  it("renders admin profile forms, summary and server-managed role notes", async () => {
    const profile = makeProfile({
      role: "admin",
      name: "Nadia Admin",
      email: "admin@example.com",
      phone: "+8801711000200",
      photoUrl: "https://example.com/nadia.jpg",
      addresses: [],
    });
    stubFetch((url) => {
      if (url === "/api/users/me") return okEnvelope({ user: profile });
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });
    renderWithProviders(<AdminProfileView />, { user: admin });

    expect(await screen.findByRole("heading", { name: "Admin profile" })).toBeInTheDocument();
    expect(
      screen.getByText(
        "Manage your administrator account details, profile photo and password. Platform roles and access stay controlled on the server.",
      ),
    ).toBeInTheDocument();

    expect(screen.getByRole("heading", { name: "Profile details" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Password" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Delivery addresses" })).not.toBeInTheDocument();
    expect(screen.getByLabelText("Full name")).toHaveValue("Nadia Admin");
    expect(screen.getByLabelText(/Phone number/)).toHaveValue("+8801711000200");
    expect(screen.getByLabelText("Current password")).toBeInTheDocument();

    const summary = within(screen.getByRole("complementary"));
    expect(summary.getByText("Nadia Admin")).toBeInTheDocument();
    expect(summary.getByText("admin@example.com")).toBeInTheDocument();
    expect(summary.getByText("Administrator")).toBeInTheDocument();
    expect(summary.getByText("Email & password")).toBeInTheDocument();
    expect(summary.getByText("Phone").nextElementSibling).toHaveTextContent("+8801711000200");
    expect(summary.getByText("Member since").nextElementSibling).toHaveTextContent(
      formatDate(profile.createdAt),
    );
    expect(
      summary.getByText(
        /Administrator access is provisioned on the server\. Profile changes here update your own account only/,
      ),
    ).toBeInTheDocument();
    expect(summary.queryByText(/You sign in with Google/)).not.toBeInTheDocument();

    expect(
      screen.getByText(
        /NityoBazar never shows your password\. Password changes sign out every device/,
      ),
    ).toBeInTheDocument();
  });

  it("shows the Google account note and hides password fields for Google admins", async () => {
    const profile = makeProfile({
      role: "admin",
      provider: "google",
      phone: null,
      photoUrl: null,
      addresses: [],
    });
    stubFetch(() => okEnvelope({ user: profile }));
    renderWithProviders(<AdminProfileView />, { user: admin });

    expect(await screen.findByRole("heading", { name: "Admin profile" })).toBeInTheDocument();

    const summary = within(screen.getByRole("complementary"));
    expect(summary.getByText("Google sign-in")).toBeInTheDocument();
    expect(summary.getByText("Phone").nextElementSibling).toHaveTextContent("Not added");
    expect(
      summary.getByText(
        "You sign in with Google. Your NityoBazar profile details can still be updated here; password changes are managed through your Google account.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText("Current password")).not.toBeInTheDocument();
    expect(screen.getByText("Google sign-in account")).toBeInTheDocument();
  });

  it("directs expired sessions to login with an admin profile return path", async () => {
    stubFetch(() => errorEnvelope(401, "UNAUTHENTICATED", "Authentication required."));
    renderWithProviders(<AdminProfileView />, { user: admin });

    expect(
      await screen.findByRole("heading", { name: "Please sign in to manage your profile." }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Your session has expired. Sign in again to update your administrator details.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Log in" })).toHaveAttribute(
      "href",
      "/login?next=%2Fadmin%2Fprofile",
    );
  });

  it("shows a retryable load error", async () => {
    const user = userEvent.setup();
    let calls = 0;
    stubFetch((url) => {
      if (url === "/api/users/me") {
        calls += 1;
        if (calls === 1) {
          return errorEnvelope(500, "INTERNAL_ERROR", "Profile database is down.");
        }
        return okEnvelope({ user: makeProfile({ role: "admin" }) });
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });
    renderWithProviders(<AdminProfileView />, { user: admin });

    expect(
      await screen.findByRole("heading", { name: "We couldn't load your profile." }),
    ).toBeInTheDocument();
    expect(screen.getByText("Profile database is down.")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("heading", { name: "Admin profile" })).toBeInTheDocument();
    expect(calls).toBe(2);
  });
});
