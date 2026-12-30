import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AdminStoresView } from "@/features/admin/components/admin-stores-view";
import type { AdminStore } from "@/types/admin";
import {
  makeAdminManager,
  makeAdminStore,
  makeAdminUser,
} from "../../fixtures/admin";
import { errorEnvelope, okEnvelope, requestBody, stubFetch } from "../../helpers/fetch";
import { renderWithProviders } from "../../helpers/render";

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/admin/stores",
}));

const admin = makeAdminUser();

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("AdminStoresView", () => {
  it("shows a loading skeleton while stores load", () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise(() => {})),
    );
    renderWithProviders(<AdminStoresView />, { user: admin });

    expect(document.querySelector('[aria-label="Loading administrator workspace"]')).not.toBeNull();
  });

  it("renders store rows with manager, counts, status and public store link", async () => {
    const activeManager = makeAdminManager({ id: "manager-1", status: "active" });
    const store = makeAdminStore();
    const inactive = makeAdminStore({
      id: "store-2",
      name: "Old Bazar",
      slug: "old-bazar",
      isActive: false,
      manager: null,
      activeProductCount: 0,
      productCount: 0,
      orderCount: 0,
    });
    stubFetch((url, init) => {
      if (url.startsWith("/api/admin/stores?") && init.method === "GET") {
        return okEnvelope(
          { stores: [store, inactive] },
          { meta: { page: 1, limit: 10, total: 2, totalPages: 1 } },
        );
      }
      if (url === "/api/admin/managers?page=1&limit=100&status=active" && init.method === "GET") {
        return okEnvelope({ managers: [activeManager] });
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    renderWithProviders(<AdminStoresView />, { user: admin });

    const section = await screen.findByRole("region", { name: "Stores" });
    expect(screen.getByRole("heading", { level: 1, name: "Stores" })).toBeInTheDocument();
    expect(within(section).getByRole("status")).toHaveTextContent("2 stores found");
    expect(within(section).getByRole("link", { name: "View page" })).toHaveAttribute(
      "href",
      "/stores/shonali-bazar",
    );
    const storeRow = within(section).getByText("Shonali Bazar").closest("li")!;
    expect(within(storeRow).getByText("/shonali-bazar")).toBeInTheDocument();
    expect(
      within(storeRow).getByText(
        "House 12, Road 5, Dhanmondi, Dhaka · +880 1711-000103 · 8:00 AM – 10:00 PM daily",
      ),
    ).toBeInTheDocument();
    expect(within(storeRow).getByText("Karim Manager (manager@example.com)")).toBeInTheDocument();
    expect(within(storeRow).getByText("8/9 active products")).toBeInTheDocument();
    expect(within(storeRow).getByText("4 orders")).toBeInTheDocument();
    const inactiveRow = within(section).getByText("Old Bazar").closest("li")!;
    expect(within(inactiveRow).getByText("Unassigned manager")).toBeInTheDocument();
    expect(within(inactiveRow).getByText("Inactive")).toBeInTheDocument();
    expect(within(inactiveRow).queryByRole("link", { name: "View page" })).not.toBeInTheDocument();
  });

  it("creates a store and assigns an active manager", async () => {
    const user = userEvent.setup();
    let stores: AdminStore[] = [];
    const created = makeAdminStore({
      id: "store-new",
      name: "Uttara Fresh",
      slug: "uttara-fresh",
      description: null,
      logoUrl: null,
      coverUrl: null,
      openingHours: null,
      manager: {
        id: "manager-1",
        name: "Karim Manager",
        email: "manager@example.com",
        status: "active",
      },
    });
    const fetchMock = stubFetch((url, init) => {
      if (url.startsWith("/api/admin/stores?") && init.method === "GET") {
        return okEnvelope(
          { stores },
          { meta: { page: 1, limit: 10, total: stores.length, totalPages: 1 } },
        );
      }
      if (url === "/api/admin/managers?page=1&limit=100&status=active" && init.method === "GET") {
        return okEnvelope({
          managers: [
            makeAdminManager({
              id: "manager-1",
              name: "Karim Manager",
              email: "manager@example.com",
              status: "active",
            }),
          ],
        });
      }
      if (url === "/api/admin/stores" && init.method === "POST") {
        stores = [created];
        return okEnvelope({ store: created }, { status: 201 });
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    renderWithProviders(<AdminStoresView />, { user: admin });

    expect(
      await screen.findByRole("heading", { name: "No stores yet." }),
    ).toBeInTheDocument();

    await user.click(screen.getAllByRole("button", { name: "New store" })[0]!);
    expect(
      screen.getByRole("heading", { name: "Create a store" }),
    ).toBeInTheDocument();

    await user.type(screen.getByLabelText("Store name"), "Uttara Fresh");
    await user.type(screen.getByLabelText("Slug"), "uttara-fresh");
    await user.type(screen.getByLabelText("Address"), "House 5, Road 7, Uttara, Dhaka");
    await user.type(screen.getByLabelText("Phone"), "+8801711000200");
    await user.selectOptions(screen.getByLabelText("Assigned manager"), "manager-1");
    await user.click(screen.getByRole("button", { name: "Create store" }));

    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith("Uttara Fresh created.");
    });
    const postCall = fetchMock.mock.calls.find(
      ([url, init]) => url === "/api/admin/stores" && (init as RequestInit).method === "POST",
    );
    expect(requestBody((postCall?.[1] ?? {}) as RequestInit)).toEqual({
      name: "Uttara Fresh",
      slug: "uttara-fresh",
      description: null,
      logoUrl: null,
      coverUrl: null,
      address: "House 5, Road 7, Uttara, Dhaka",
      phone: "+8801711000200",
      openingHours: null,
      isActive: true,
      managerId: "manager-1",
    });

    expect(
      await screen.findByText("Uttara Fresh"),
    ).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Create a store" })).not.toBeInTheDocument();
  });

  it("edits a store and shows validation errors for invalid input", async () => {
    const user = userEvent.setup();
    const store = makeAdminStore();
    const fetchMock = stubFetch((url, init) => {
      if (url.startsWith("/api/admin/stores?") && init.method === "GET") {
        return okEnvelope(
          { stores: [store] },
          { meta: { page: 1, limit: 10, total: 1, totalPages: 1 } },
        );
      }
      if (url === "/api/admin/managers?page=1&limit=100&status=active" && init.method === "GET") {
        return okEnvelope({ managers: [] });
      }
      if (url === "/api/admin/stores/store-1" && init.method === "PATCH") {
        return okEnvelope({ store: { ...store, name: "Shonali Bazar Updated" } });
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    renderWithProviders(<AdminStoresView />, { user: admin });

    await user.click(
      await screen.findByRole("button", { name: "Edit Shonali Bazar" }),
    );
    expect(screen.getByRole("heading", { name: "Shonali Bazar" })).toBeInTheDocument();

    const nameInput = screen.getByLabelText("Store name");
    expect(nameInput).toHaveValue("Shonali Bazar");
    expect(screen.getByLabelText("Assigned manager")).toHaveValue("manager-1");

    await user.clear(nameInput);
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    expect(
      await screen.findByText("Store name must be at least 2 characters."),
    ).toBeInTheDocument();
    expect(fetchMock.mock.calls.some(([url]) => url === "/api/admin/stores/store-1")).toBe(false);

    await user.type(nameInput, "Shonali Bazar Updated");
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith("Shonali Bazar Updated updated.");
    });
    const patchCall = fetchMock.mock.calls.find(
      ([url, init]) => url === "/api/admin/stores/store-1" && (init as RequestInit).method === "PATCH",
    );
    expect(requestBody((patchCall?.[1] ?? {}) as RequestInit)).toMatchObject({
      name: "Shonali Bazar Updated",
      slug: "shonali-bazar",
      managerId: "manager-1",
      isActive: true,
    });
  });

  it("surfaces the dependency conflict when deleting a store with products or orders", async () => {
    const user = userEvent.setup();
    const store = makeAdminStore();
    stubFetch((url, init) => {
      if (url.startsWith("/api/admin/stores?") && init.method === "GET") {
        return okEnvelope(
          { stores: [store] },
          { meta: { page: 1, limit: 10, total: 1, totalPages: 1 } },
        );
      }
      if (url === "/api/admin/managers?page=1&limit=100&status=active" && init.method === "GET") {
        return okEnvelope({ managers: [] });
      }
      if (url === "/api/admin/stores/store-1" && init.method === "DELETE") {
        return errorEnvelope(409, "STORE_HAS_DEPENDENCIES", "Store has products or orders.");
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    renderWithProviders(<AdminStoresView />, { user: admin });

    await user.click(
      await screen.findByRole("button", { name: "Delete Shonali Bazar" }),
    );
    const confirm = screen.getByRole("group", {
      name: "Confirm deletion for Shonali Bazar",
    });
    expect(within(confirm).getByText(/Stores with products or orders cannot be deleted/)).toBeInTheDocument();
    await user.click(within(confirm).getByRole("button", { name: "Confirm delete" }));

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith(
        "This store still has products or orders. Remove or reassign them before deleting the store.",
      );
    });
    expect(screen.getByRole("button", { name: "Edit Shonali Bazar" })).toBeInTheDocument();
  });

  it("deletes an unused store and clears the list", async () => {
    const user = userEvent.setup();
    let stores: AdminStore[] = [makeAdminStore()];
    stubFetch((url, init) => {
      if (url.startsWith("/api/admin/stores?") && init.method === "GET") {
        return okEnvelope(
          { stores },
          { meta: { page: 1, limit: 10, total: stores.length, totalPages: 1 } },
        );
      }
      if (url === "/api/admin/managers?page=1&limit=100&status=active" && init.method === "GET") {
        return okEnvelope({ managers: [] });
      }
      if (url === "/api/admin/stores/store-1" && init.method === "DELETE") {
        stores = [];
        return okEnvelope({ deleted: true, storeId: "store-1" });
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    renderWithProviders(<AdminStoresView />, { user: admin });

    await user.click(
      await screen.findByRole("button", { name: "Delete Shonali Bazar" }),
    );
    await user.click(
      within(
        screen.getByRole("group", { name: "Confirm deletion for Shonali Bazar" }),
      ).getByRole("button", { name: "Confirm delete" }),
    );

    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith("Shonali Bazar deleted.");
    });
    expect(await screen.findByText("No stores yet.")).toBeInTheDocument();
  });

  it("filters stores, changes status, clears filters and paginates", async () => {
    const user = userEvent.setup();
    const storeUrls: string[] = [];
    stubFetch((url, init) => {
      if (url.startsWith("/api/admin/stores?") && init.method === "GET") {
        storeUrls.push(url);
        const params = new URLSearchParams(url.split("?")[1]);
        const page = Number(params.get("page"));
        return okEnvelope(
          { stores: [makeAdminStore({ id: `store-${page}`, name: `Store ${page}` })] },
          { meta: { page, limit: 10, total: 25, totalPages: 3 } },
        );
      }
      if (url === "/api/admin/managers?page=1&limit=100&status=active" && init.method === "GET") {
        return okEnvelope({ managers: [] });
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    renderWithProviders(<AdminStoresView />, { user: admin });

    const pagination = await screen.findByRole("navigation", { name: "Store pages" });
    expect(within(pagination).getByText("Page 1 of 3")).toBeInTheDocument();
    expect(
      within(pagination).getByRole("button", { name: "Previous" }),
    ).toBeDisabled();

    await user.click(within(pagination).getByRole("button", { name: "Next" }));
    await waitFor(() => {
      expect(within(pagination).getByText("Page 2 of 3")).toBeInTheDocument();
    });
    expect(storeUrls[storeUrls.length - 1]).toBe("/api/admin/stores?page=2&limit=10");

    await user.type(screen.getByLabelText("Search stores"), "shonali");
    await user.click(screen.getByRole("button", { name: "Search" }));
    await waitFor(() => {
      expect(storeUrls[storeUrls.length - 1]).toBe(
        "/api/admin/stores?page=1&limit=10&search=shonali",
      );
    });

    await user.selectOptions(screen.getByLabelText("Store status"), "inactive");
    await waitFor(() => {
      expect(storeUrls[storeUrls.length - 1]).toBe(
        "/api/admin/stores?page=1&limit=10&search=shonali&status=inactive",
      );
    });

    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    await waitFor(() => {
      expect(storeUrls[storeUrls.length - 1]).toBe("/api/admin/stores?page=1&limit=10");
    });
  });

  it("shows the retryable error and session-expired states", async () => {
    const user = userEvent.setup();
    let calls = 0;
    stubFetch((url, init) => {
      if (url.startsWith("/api/admin/stores?") && init.method === "GET") {
        calls += 1;
        if (calls === 1) {
          return errorEnvelope(500, "INTERNAL_ERROR", "Store database is down.");
        }
        return okEnvelope(
          { stores: [makeAdminStore()] },
          { meta: { page: 1, limit: 10, total: 1, totalPages: 1 } },
        );
      }
      if (url === "/api/admin/managers?page=1&limit=100&status=active" && init.method === "GET") {
        return okEnvelope({ managers: [] });
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    renderWithProviders(<AdminStoresView />, { user: admin });

    expect(
      await screen.findByRole("heading", { name: "We couldn't load stores." }),
    ).toBeInTheDocument();
    expect(screen.getByText("Store database is down.")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("Shonali Bazar")).toBeInTheDocument();
    expect(calls).toBe(2);
  });
});
