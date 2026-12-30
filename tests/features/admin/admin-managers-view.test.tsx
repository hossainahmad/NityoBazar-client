import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AdminManagersView } from "@/features/admin/components/admin-managers-view";
import type { AdminManager } from "@/types/admin";
import { makeAdminManager, makeAdminUser } from "../../fixtures/admin";
import { errorEnvelope, okEnvelope, requestBody, stubFetch } from "../../helpers/fetch";
import { renderWithProviders } from "../../helpers/render";

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/admin/managers",
}));

const admin = makeAdminUser();

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("AdminManagersView", () => {
  it("shows a loading skeleton while manager accounts load", () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise(() => {})),
    );
    renderWithProviders(<AdminManagersView />, { user: admin });

    expect(document.querySelector('[aria-label="Loading administrator workspace"]')).not.toBeNull();
  });

  it("lists, searches, approves and deactivates manager accounts", async () => {
    const user = userEvent.setup();
    let managers: AdminManager[] = [
      makeAdminManager({
        id: "manager-1",
        name: "Karim Manager",
        email: "manager@example.com",
        status: "pending",
      }),
      makeAdminManager({
        id: "manager-2",
        name: "Rina Active",
        email: "rina@example.com",
        status: "active",
      }),
    ];
    const managerUrls: string[] = [];
    const fetchMock = stubFetch((url, init) => {
      if (url.startsWith("/api/admin/managers?") && init.method === "GET") {
        managerUrls.push(url);
        return okEnvelope(
          { managers },
          { meta: { page: 1, limit: 10, total: managers.length, totalPages: 1 } },
        );
      }
      if (url === "/api/admin/managers/manager-1/status" && init.method === "PATCH") {
        const body = requestBody(init as RequestInit) as { status: "active" | "inactive" };
        managers = managers.map((manager) =>
          manager.id === "manager-1" ? { ...manager, status: body.status } : manager,
        );
        return okEnvelope({ manager: managers[0] });
      }
      if (url === "/api/admin/managers/manager-2/status" && init.method === "PATCH") {
        const body = requestBody(init as RequestInit) as { status: "active" | "inactive" };
        managers = managers.map((manager) =>
          manager.id === "manager-2" ? { ...manager, status: body.status } : manager,
        );
        return okEnvelope({ manager: managers.find((manager) => manager.id === "manager-2") });
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    renderWithProviders(<AdminManagersView />, { user: admin });

    const accounts = await screen.findByRole("region", {
      name: "Store manager accounts",
    });
    expect(
      screen.getByRole("heading", { level: 1, name: "Manager approvals & access" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "My profile" })).toHaveAttribute(
      "href",
      "/admin/profile",
    );
    expect(
      screen.getByRole("link", { name: /Stores workspace/ }),
    ).toHaveAttribute("href", "/admin/stores");
    expect(within(accounts).getByRole("status")).toHaveTextContent("2 managers found");

    const karimRow = within(accounts).getByText("manager@example.com").closest("li")!;
    expect(within(karimRow).getByText("Pending approval")).toBeInTheDocument();
    expect(within(karimRow).getByText(/Applied .* · Email & password/)).toBeInTheDocument();

    const rinaRow = within(accounts).getByText("rina@example.com").closest("li")!;
    expect(within(rinaRow).getByText("Active", { exact: true })).toBeInTheDocument();

    // Search narrows the request query.
    await user.type(screen.getByLabelText("Search managers"), " karim ");
    await user.click(within(accounts).getByRole("button", { name: "Search" }));
    await waitFor(() => {
      expect(managerUrls[managerUrls.length - 1]).toBe(
        "/api/admin/managers?page=1&limit=10&search=karim",
      );
    });

    await user.selectOptions(screen.getByLabelText("Account status"), "pending");
    await waitFor(() => {
      expect(managerUrls[managerUrls.length - 1]).toBe(
        "/api/admin/managers?page=1&limit=10&search=karim&status=pending",
      );
    });
    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    await waitFor(() => {
      expect(managerUrls[managerUrls.length - 1]).toBe("/api/admin/managers?page=1&limit=10");
    });

    // Approve the pending manager.
    await user.click(within(karimRow).getByRole("button", { name: "Approve Karim Manager" }));
    await waitFor(() => {
      expect(within(karimRow).getByText("Active", { exact: true })).toBeInTheDocument();
    });
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/admin/managers/manager-1/status",
      expect.objectContaining({ method: "PATCH" }),
    );
    const approveCall = fetchMock.mock.calls.find(
      ([url]) => url === "/api/admin/managers/manager-1/status",
    );
    expect(requestBody((approveCall?.[1] ?? {}) as RequestInit)).toEqual({ status: "active" });
    expect(toast.success).toHaveBeenCalledWith("Karim Manager can now sign in.");

    // Deactivate needs inline confirmation; cancel leaves the row active.
    await user.click(within(rinaRow).getByRole("button", { name: "Deactivate Rina Active" }));
    let confirm = within(rinaRow).getByRole("group", {
      name: "Confirm deactivation for Rina Active",
    });
    expect(confirm).toBeVisible();
    await user.click(within(confirm).getByRole("button", { name: "Cancel" }));
    expect(
      within(rinaRow).queryByRole("group", { name: "Confirm deactivation for Rina Active" }),
    ).not.toBeInTheDocument();

    await user.click(within(rinaRow).getByRole("button", { name: "Deactivate Rina Active" }));
    confirm = within(rinaRow).getByRole("group", { name: "Confirm deactivation for Rina Active" });
    await user.click(within(confirm).getByRole("button", { name: "Confirm deactivate" }));
    await waitFor(() => {
      expect(within(rinaRow).getByText("Inactive", { exact: true })).toBeInTheDocument();
    });
    expect(toast.success).toHaveBeenCalledWith("Rina Active has been deactivated.");

    // Reactivating restores the active state.
    await user.click(within(rinaRow).getByRole("button", { name: "Reactivate Rina Active" }));
    await waitFor(() => {
      expect(within(rinaRow).getByText("Active", { exact: true })).toBeInTheDocument();
    });
  });

  it("shows a retryable load error and a session-expired login prompt", async () => {
    const user = userEvent.setup();
    let calls = 0;
    let mode: "error" | "ok" | "unauth" = "error";
    stubFetch((url, init) => {
      if (url.startsWith("/api/admin/managers?") && init.method === "GET") {
        calls += 1;
        if (mode === "error") {
          return errorEnvelope(500, "INTERNAL_ERROR", "Manager database is down.");
        }
        if (mode === "unauth") {
          return errorEnvelope(401, "UNAUTHENTICATED", "Authentication required.");
        }
        return okEnvelope(
          { managers: [makeAdminManager()] },
          { meta: { page: 1, limit: 10, total: 1, totalPages: 1 } },
        );
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    renderWithProviders(<AdminManagersView />, { user: admin });

    expect(
      await screen.findByRole("heading", { name: "We couldn't load manager accounts." }),
    ).toBeInTheDocument();
    expect(screen.getByText("Manager database is down.")).toBeInTheDocument();

    mode = "ok";
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(
      await screen.findByRole("heading", { name: "Store manager accounts" }),
    ).toBeInTheDocument();
    expect(calls).toBe(2);
  });

  it("shows the session-expired prompt for 401 responses", async () => {
    stubFetch((url, init) => {
      if (url.startsWith("/api/admin/managers?") && init.method === "GET") {
        return errorEnvelope(401, "UNAUTHENTICATED", "Authentication required.");
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    renderWithProviders(<AdminManagersView />, { user: admin });

    expect(
      await screen.findByRole("heading", { name: "Please sign in to your admin workspace." }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Log in" })).toHaveAttribute(
      "href",
      "/login?next=%2Fadmin%2Fmanagers",
    );
  });
});
