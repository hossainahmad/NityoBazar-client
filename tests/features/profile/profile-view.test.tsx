import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ProfileView } from "@/features/profile/components/profile-view";
import { formatDate } from "@/lib/format";
import { makeAddress, makeProfile, makeUser } from "../../fixtures/phase5";
import { errorEnvelope, okEnvelope, stubFetch } from "../../helpers/fetch";
import { renderWithProviders } from "../../helpers/render";

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/dashboard/profile",
  useRouter: () => ({
    replace: vi.fn(),
    refresh: vi.fn(),
    push: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    prefetch: vi.fn(),
  }),
}));

const customer = makeUser();

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("ProfileView", () => {
  it("shows a loading placeholder while the profile loads", () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise(() => {})),
    );

    renderWithProviders(<ProfileView />, { user: customer });

    expect(document.querySelector('[aria-label="Loading profile"]')).not.toBeNull();
  });

  it("directs expired sessions to login with a profile return path", async () => {
    stubFetch(() => errorEnvelope(401, "UNAUTHENTICATED", "Authentication required."));
    renderWithProviders(<ProfileView />, { user: customer });

    expect(
      await screen.findByRole("heading", { name: "Please sign in to manage your profile." }),
    ).toBeInTheDocument();
    expect(screen.getByText("Your session has expired. Sign in again to update your details.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Log in" })).toHaveAttribute(
      "href",
      "/login?next=%2Fdashboard%2Fprofile",
    );
  });

  it("shows a retryable load error when the profile request fails", async () => {
    const user = userEvent.setup();
    let calls = 0;
    const profile = makeProfile();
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
    renderWithProviders(<ProfileView />, { user: customer });

    expect(
      await screen.findByRole("heading", { name: "We couldn't load your profile." }),
    ).toBeInTheDocument();
    expect(screen.getByText("Profile database is down.")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Try again" }));

    expect(
      await screen.findByRole("heading", { name: "Profile & settings" }),
    ).toBeInTheDocument();
    expect(calls).toBe(2);
  });

  it("renders the profile sections, summary card and member details", async () => {
    const profile = makeProfile({
      phone: "+8801711000000",
      photoUrl: "https://example.com/ayesha.jpg",
      addresses: [
        makeAddress(),
        makeAddress({ id: "addr-2", label: "Office", isDefault: false }),
      ],
    });
    stubFetch(() => okEnvelope({ user: profile }));
    renderWithProviders(<ProfileView />, { user: customer });

    expect(
      await screen.findByRole("heading", { name: "Profile & settings" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Manage your personal details, profile photo, password and saved delivery addresses.",
      ),
    ).toBeInTheDocument();

    expect(screen.getByRole("heading", { name: "Profile details" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Password" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Delivery addresses" })).toBeInTheDocument();

    expect(screen.getByLabelText("Full name")).toHaveValue("Ayesha Rahman");
    expect(screen.getByLabelText(/Phone number/)).toHaveValue("+8801711000000");
    expect(screen.getByLabelText(/Photo URL/)).toHaveValue("https://example.com/ayesha.jpg");
    expect(screen.getByLabelText("Current password")).toBeInTheDocument();

    const summary = screen.getByRole("complementary");
    const scope = within(summary);
    expect(scope.getByText("Ayesha Rahman")).toBeInTheDocument();
    expect(scope.getByText("ayesha@example.com")).toBeInTheDocument();
    expect(scope.getByText("Customer")).toBeInTheDocument();
    expect(scope.getByText("Email & password")).toBeInTheDocument();
    expect(scope.getByText("Phone").nextElementSibling).toHaveTextContent("+8801711000000");
    expect(scope.getByText("Member since").nextElementSibling).toHaveTextContent(
      formatDate(profile.createdAt),
    );
    expect(scope.getByText("Saved addresses").nextElementSibling).toHaveTextContent("2");
    expect(
      scope.getByText(/Your email address is used to sign in and isn't editable here/),
    ).toBeInTheDocument();
  });

  it("renders a Google account notice, role label and Not added phone", async () => {
    const profile = makeProfile({
      provider: "google",
      role: "manager",
      phone: null,
      photoUrl: null,
      addresses: [],
    });
    stubFetch(() => okEnvelope({ user: profile }));
    renderWithProviders(<ProfileView />, { user: customer });

    expect(
      await screen.findByRole("heading", { name: "Profile & settings" }),
    ).toBeInTheDocument();

    const summary = within(screen.getByRole("complementary"));
    expect(summary.getByText("Store manager")).toBeInTheDocument();
    expect(summary.getByText("Google sign-in")).toBeInTheDocument();
    expect(summary.getByText("Phone").nextElementSibling).toHaveTextContent("Not added");
    expect(summary.getByText("Saved addresses").nextElementSibling).toHaveTextContent("0");

    expect(screen.getByText("Google sign-in account")).toBeInTheDocument();
    expect(
      screen.getByText(
        "You sign in with Google. Your NityoBazar account doesn't have a separate password to change — manage your sign-in with Google instead.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText("Current password")).not.toBeInTheDocument();
    expect(screen.getByText("No saved addresses yet.")).toBeInTheDocument();
  });
});
