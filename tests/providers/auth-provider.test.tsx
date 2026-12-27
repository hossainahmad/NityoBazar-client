import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { AuthProvider, useAuth } from "@/providers/auth-provider";
import type { SessionUser } from "@/types/auth";

const manager: SessionUser = {
  id: "manager-1",
  name: "Karim Store",
  email: "karim@example.com",
  role: "manager",
  status: "active",
};

function Probe() {
  const { user, status, isAuthenticated, signOut } = useAuth();
  return (
    <div>
      <p data-testid="status">{status}</p>
      <p data-testid="authenticated">{String(isAuthenticated)}</p>
      <p data-testid="user">{user ? `${user.name} (${user.role})` : "guest"}</p>
      <button type="button" onClick={signOut}>
        Sign out
      </button>
    </div>
  );
}

describe("AuthProvider", () => {
  it("starts unauthenticated by default in Phase 2", () => {
    render(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    );

    expect(screen.getByTestId("status")).toHaveTextContent("unauthenticated");
    expect(screen.getByTestId("authenticated")).toHaveTextContent("false");
    expect(screen.getByTestId("user")).toHaveTextContent("guest");
  });

  it("accepts an initial user and clears the client session on signOut", async () => {
    const user = userEvent.setup();
    render(
      <AuthProvider initialUser={manager}>
        <Probe />
      </AuthProvider>,
    );

    expect(screen.getByTestId("status")).toHaveTextContent("authenticated");
    expect(screen.getByTestId("authenticated")).toHaveTextContent("true");
    expect(screen.getByTestId("user")).toHaveTextContent("Karim Store (manager)");

    await user.click(screen.getByRole("button", { name: "Sign out" }));

    expect(screen.getByTestId("status")).toHaveTextContent("unauthenticated");
    expect(screen.getByTestId("authenticated")).toHaveTextContent("false");
    expect(screen.getByTestId("user")).toHaveTextContent("guest");
  });

  it("throws a clear error when useAuth is used outside the provider", () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});

    expect(() => render(<Probe />)).toThrow("useAuth must be used within an <AuthProvider>.");

    consoleError.mockRestore();
  });
});
