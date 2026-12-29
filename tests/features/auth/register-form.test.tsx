import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { RegisterForm } from "@/features/auth/components/register-form";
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
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    replace: nav.replace,
    refresh: nav.refresh,
    push: vi.fn(),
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

function renderRegister() {
  return renderWithProviders(
    <>
      <RegisterForm />
      <UserProbe />
    </>,
  );
}

async function fillRequiredFields(
  user: ReturnType<typeof userEvent.setup>,
  overrides: { password?: string; confirm?: string } = {},
) {
  await user.type(screen.getByLabelText("Full name"), "Ayesha Rahman");
  await user.type(screen.getByLabelText("Email address"), "Ayesha@Example.com");
  await user.type(screen.getByLabelText("Password"), overrides.password ?? "Secret1");
  await user.type(screen.getByLabelText("Confirm password"), overrides.confirm ?? "Secret1");
}

beforeEach(() => {
  nav.params = new URLSearchParams();
  vi.clearAllMocks();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("RegisterForm", () => {
  it("renders the registration card with customer selected by default", () => {
    renderRegister();

    expect(screen.getByRole("heading", { name: "Create your account" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: /I want to shop/ })).toBeChecked();
    expect(screen.getByRole("radio", { name: /I manage a store/ })).not.toBeChecked();
    expect(screen.queryByText(/Manager accounts stay pending/)).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Log in" })).toHaveAttribute("href", "/login");
    expect(screen.getByRole("button", { name: "Sign up with Google" })).toBeInTheDocument();
  });

  it("warns that manager accounts require approval when selected", async () => {
    const user = userEvent.setup();
    renderRegister();

    await user.click(screen.getByRole("radio", { name: /I manage a store/ }));

    expect(screen.getByText(/Manager accounts stay pending/)).toBeInTheDocument();
    expect(screen.getByText(/won't be signed in automatically/)).toBeInTheDocument();
  });

  it("validates password rules and confirmation before submitting", async () => {
    const user = userEvent.setup();
    const fetchMock = stubFetch(() => errorEnvelope(500, "UNEXPECTED", "Should not be called"));
    renderRegister();

    await user.click(screen.getByRole("button", { name: "Create account" }));
    expect(await screen.findByText("Name must be at least 2 characters.")).toBeInTheDocument();
    expect(screen.getByText("Email is required.")).toBeInTheDocument();
    expect(screen.getByText("Please confirm your password.")).toBeInTheDocument();

    await fillRequiredFields(user, { password: "secret1", confirm: "secret1" });
    await user.click(screen.getByRole("button", { name: "Create account" }));
    expect(
      await screen.findByText("Password must contain at least one uppercase letter."),
    ).toBeInTheDocument();

    await user.clear(screen.getByLabelText("Password"));
    await user.type(screen.getByLabelText("Password"), "Secret1");
    await user.clear(screen.getByLabelText("Confirm password"));
    await user.type(screen.getByLabelText("Confirm password"), "Secret2");
    await user.click(screen.getByRole("button", { name: "Create account" }));
    expect(await screen.findByText("Passwords do not match.")).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("registers a customer, signs them in and redirects to the dashboard", async () => {
    const user = userEvent.setup();
    const customer = makeUser();
    const fetchMock = stubFetch((url, init) => {
      if (url === "/api/auth/register" && init.method === "POST") {
        return okEnvelope({ user: customer, requiresApproval: false });
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });
    renderRegister();

    await fillRequiredFields(user);
    await user.click(screen.getByRole("button", { name: "Create account" }));

    await waitFor(() => {
      expect(nav.replace).toHaveBeenCalledWith("/dashboard");
    });
    const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(requestBody(init)).toEqual({
      name: "Ayesha Rahman",
      email: "ayesha@example.com",
      password: "Secret1",
      role: "customer",
    });
    expect(nav.refresh).toHaveBeenCalledTimes(1);
    expect(toast.success).toHaveBeenCalledWith("Welcome to NityoBazar!");
    expect(screen.getByTestId("user-probe")).toHaveTextContent("ayesha@example.com (customer)");
  });

  it("preserves a safe next route and sends a trimmed photoUrl", async () => {
    const user = userEvent.setup();
    nav.params = new URLSearchParams("next=/products/fresh-tomatoes");
    const fetchMock = stubFetch(() => okEnvelope({ user: makeUser(), requiresApproval: false }));
    renderRegister();

    expect(screen.getByRole("link", { name: "Log in" })).toHaveAttribute(
      "href",
      "/login?next=%2Fproducts%2Ffresh-tomatoes",
    );

    await fillRequiredFields(user);
    await user.type(
      screen.getByLabelText(/Photo URL/),
      " https://cdn.example.com/avatar.jpg ",
    );
    await user.click(screen.getByRole("button", { name: "Create account" }));

    await waitFor(() => {
      expect(nav.replace).toHaveBeenCalledWith("/products/fresh-tomatoes");
    });
    const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(requestBody(init)).toMatchObject({
      photoUrl: "https://cdn.example.com/avatar.jpg",
    });
  });

  it("shows the pending-approval panel for managers without signing in", async () => {
    const user = userEvent.setup();
    const manager = makeUser({
      name: "Karim Store",
      email: "karim@example.com",
      role: "manager",
      status: "pending",
    });
    const fetchMock = stubFetch(() =>
      okEnvelope({ user: manager, requiresApproval: true }),
    );
    renderRegister();

    await fillRequiredFields(user);
    await user.click(screen.getByRole("radio", { name: /I manage a store/ }));
    await user.click(screen.getByRole("button", { name: "Create account" }));

    expect(
      await screen.findByRole("heading", {
        name: "Your store manager account is awaiting approval.",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Karim Store \(karim@example.com\)/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Go to login" })).toHaveAttribute("href", "/login");
    const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(requestBody(init)).toMatchObject({ role: "manager" });
    expect(nav.replace).not.toHaveBeenCalled();
    expect(toast.success).not.toHaveBeenCalled();
    expect(screen.getByTestId("user-probe")).toHaveTextContent("guest");
  });

  it("shows mapped API errors such as duplicate email", async () => {
    const user = userEvent.setup();
    stubFetch(() => errorEnvelope(409, "EMAIL_IN_USE", "Email already registered"));
    renderRegister();

    await fillRequiredFields(user);
    await user.click(screen.getByRole("button", { name: "Create account" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "An account with this email already exists. Try logging in instead.",
    );
    expect(nav.replace).not.toHaveBeenCalled();
  });
});
