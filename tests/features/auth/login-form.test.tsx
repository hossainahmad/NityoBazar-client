import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { LoginForm } from "@/features/auth/components/login-form";
import { useAuth } from "@/providers/auth-provider";
import { makeUser } from "../../fixtures/phase5";
import { errorEnvelope, okEnvelope, requestBody, stubFetch } from "../../helpers/fetch";
import { renderWithProviders } from "../../helpers/render";

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

const nav = vi.hoisted(() => ({
  params: new URLSearchParams(),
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
  useSearchParams: () => nav.params,
}));

function UserProbe() {
  const { user } = useAuth();
  return <p data-testid="user-probe">{user ? `${user.email} (${user.role})` : "guest"}</p>;
}

function renderLogin(user = null as ReturnType<typeof makeUser> | null) {
  return renderWithProviders(
    <>
      <LoginForm />
      <UserProbe />
    </>,
    { user },
  );
}

beforeEach(() => {
  nav.params = new URLSearchParams();
  vi.clearAllMocks();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("LoginForm", () => {
  it("renders the login card with supporting links", () => {
    renderLogin();

    expect(screen.getByRole("heading", { name: "Log in to NityoBazar" })).toBeInTheDocument();
    expect(screen.getByLabelText("Email address")).toBeInTheDocument();
    expect(screen.getByLabelText("Password")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Forgot password?" })).toHaveAttribute(
      "href",
      "/forgot-password",
    );
    expect(screen.getByRole("link", { name: "Create an account" })).toHaveAttribute(
      "href",
      "/register",
    );
    expect(screen.getByRole("button", { name: "Continue with Google" })).toBeInTheDocument();
  });

  it("validates empty and malformed fields before calling the API", async () => {
    const user = userEvent.setup();
    const fetchMock = stubFetch(() => errorEnvelope(500, "UNEXPECTED", "Should not be called"));
    renderLogin();

    await user.click(screen.getByRole("button", { name: "Log in" }));
    expect(await screen.findByText("Email is required.")).toBeInTheDocument();
    expect(screen.getByText("Password is required.")).toBeInTheDocument();

    await user.type(screen.getByLabelText("Email address"), "not-an-email");
    await user.type(screen.getByLabelText("Password"), "Secret1");
    await user.click(screen.getByRole("button", { name: "Log in" }));
    expect(await screen.findByText("Enter a valid email address.")).toBeInTheDocument();

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("logs in, updates the session and redirects to the role dashboard", async () => {
    const user = userEvent.setup();
    const customer = makeUser();
    const fetchMock = stubFetch((url, init) => {
      if (url === "/api/auth/login" && init.method === "POST") {
        return okEnvelope({ user: customer });
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });
    renderLogin();

    await user.type(screen.getByLabelText("Email address"), "  Ayesha@Example.com ");
    await user.type(screen.getByLabelText("Password"), "Secret1");
    await user.click(screen.getByRole("button", { name: "Log in" }));

    await waitFor(() => {
      expect(nav.replace).toHaveBeenCalledWith("/dashboard");
    });
    const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(requestBody(init)).toEqual({
      email: "ayesha@example.com",
      password: "Secret1",
    });
    expect(nav.refresh).toHaveBeenCalledTimes(1);
    expect(toast.success).toHaveBeenCalledWith("Welcome back, Ayesha!");
    expect(screen.getByTestId("user-probe")).toHaveTextContent("ayesha@example.com (customer)");
  });

  it("honours a safe next target over the role dashboard", async () => {
    const user = userEvent.setup();
    nav.params = new URLSearchParams("next=/cart?source=login");
    const manager = makeUser({ role: "manager", name: "Karim Store" });
    stubFetch(() => okEnvelope({ user: manager }));
    renderLogin();

    expect(screen.getByRole("link", { name: "Create an account" })).toHaveAttribute(
      "href",
      "/register?next=%2Fcart%3Fsource%3Dlogin",
    );

    await user.type(screen.getByLabelText("Email address"), "karim@example.com");
    await user.type(screen.getByLabelText("Password"), "Secret1");
    await user.click(screen.getByRole("button", { name: "Log in" }));

    await waitFor(() => {
      expect(nav.replace).toHaveBeenCalledWith("/cart?source=login");
    });
    expect(toast.success).toHaveBeenCalledWith("Welcome back, Karim!");
  });

  it("redirects managers and admins to their own dashboards", async () => {
    const user = userEvent.setup();
    stubFetch(() => okEnvelope({ user: makeUser({ role: "admin" }) }));
    renderLogin();

    await user.type(screen.getByLabelText("Email address"), "admin@example.com");
    await user.type(screen.getByLabelText("Password"), "Secret1");
    await user.click(screen.getByRole("button", { name: "Log in" }));

    await waitFor(() => {
      expect(nav.replace).toHaveBeenCalledWith("/admin");
    });
  });

  it("shows mapped API errors without redirecting", async () => {
    const user = userEvent.setup();
    stubFetch(() => errorEnvelope(401, "INVALID_CREDENTIALS", "Wrong credentials"));
    renderLogin();

    await user.type(screen.getByLabelText("Email address"), "ayesha@example.com");
    await user.type(screen.getByLabelText("Password"), "wrong-password");
    await user.click(screen.getByRole("button", { name: "Log in" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "The email or password you entered is incorrect.",
    );
    expect(nav.replace).not.toHaveBeenCalled();
    expect(screen.getByTestId("user-probe")).toHaveTextContent("guest");
  });

  it("shows pending approval errors from the API", async () => {
    const user = userEvent.setup();
    stubFetch(() => errorEnvelope(403, "ACCOUNT_PENDING_APPROVAL", "Pending"));
    renderLogin();

    await user.type(screen.getByLabelText("Email address"), "karim@example.com");
    await user.type(screen.getByLabelText("Password"), "Secret1");
    await user.click(screen.getByRole("button", { name: "Log in" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      /awaiting administrator approval/,
    );
  });

  it("explains OAuth callback errors and password-change notices from the query string", () => {
    nav.params = new URLSearchParams("error=google_cancelled&notice=password-changed");
    renderLogin();

    expect(screen.getByRole("alert")).toHaveTextContent("Google sign-in was cancelled.");
    expect(screen.getByRole("status")).toHaveTextContent(
      "Password updated. Sign in with your new password.",
    );
  });

  it("ignores unknown query error and notice codes", () => {
    nav.params = new URLSearchParams("error=unknown&notice=other");
    renderLogin();

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
