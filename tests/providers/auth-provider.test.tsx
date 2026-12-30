import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { queryKeys } from "@/lib/query-keys";
import { AuthProvider, useAuth } from "@/providers/auth-provider";
import type { SessionUser } from "@/types/auth";
import { makeUser } from "../fixtures/phase5";
import { errorEnvelope, okEnvelope, requestBody, stubFetch } from "../helpers/fetch";

const manager: SessionUser = makeUser({
  id: "manager-1",
  name: "Karim Store",
  email: "karim@example.com",
  role: "manager",
  phone: null,
});

const otherCustomer = makeUser({ id: "user-2", name: "Other Shopper", email: "other@example.com" });

function createClient(): QueryClient {
  return new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  });
}

function Probe() {
  const { user, status, isAuthenticated, signOut, setUser, refreshUser } = useAuth();
  return (
    <div>
      <p data-testid="status">{status}</p>
      <p data-testid="authenticated">{String(isAuthenticated)}</p>
      <p data-testid="user">{user ? `${user.name} (${user.role})` : "guest"}</p>
      <button type="button" onClick={() => void signOut()}>
        Sign out
      </button>
      <button type="button" onClick={() => setUser(otherCustomer)}>
        Switch account
      </button>
      <button type="button" onClick={() => void setUser(null)}>
        Clear locally
      </button>
      <button type="button" onClick={() => void refreshUser()}>
        Refresh
      </button>
    </div>
  );
}

function renderProvider(
  queryClient: QueryClient,
  initialUser?: SessionUser | null,
) {
  return render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider initialUser={initialUser}>
        <Probe />
      </AuthProvider>
    </QueryClientProvider>,
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("AuthProvider", () => {
  it("loads the session from /api/auth/me when no initial user is seeded", async () => {
    const fetchMock = stubFetch((url) => {
      if (url === "/api/auth/me") return okEnvelope({ user: manager });
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    renderProvider(createClient());

    expect(screen.getByTestId("status")).toHaveTextContent("loading");
    expect(screen.getByTestId("user")).toHaveTextContent("guest");

    await waitFor(() => {
      expect(screen.getByTestId("status")).toHaveTextContent("authenticated");
    });
    expect(screen.getByTestId("authenticated")).toHaveTextContent("true");
    expect(screen.getByTestId("user")).toHaveTextContent("Karim Store (manager)");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[0]).toBe("/api/auth/me");
    expect(fetchMock.mock.calls[0]?.[1]).toMatchObject({
      method: "GET",
      credentials: "include",
    });
  });

  it("treats a 401 from /api/auth/me as a guest session without retrying", async () => {
    const fetchMock = stubFetch(() =>
      errorEnvelope(401, "UNAUTHENTICATED", "Authentication is required."),
    );

    renderProvider(createClient());

    await waitFor(() => {
      expect(screen.getByTestId("status")).toHaveTextContent("unauthenticated");
    });
    expect(screen.getByTestId("authenticated")).toHaveTextContent("false");
    expect(screen.getByTestId("user")).toHaveTextContent("guest");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("accepts a seeded initial user (including null) without calling /api/auth/me", () => {
    const fetchMock = stubFetch(() => errorEnvelope(500, "UNEXPECTED", "Should not be called"));

    renderProvider(createClient(), null);

    expect(screen.getByTestId("status")).toHaveTextContent("unauthenticated");
    expect(screen.getByTestId("user")).toHaveTextContent("guest");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("POSTs /api/auth/logout, clears the local session and removes private caches", async () => {
    const user = userEvent.setup();
    const queryClient = createClient();
    queryClient.setQueryData(queryKeys.cart, { marker: "cart" });
    queryClient.setQueryData(queryKeys.profile, { marker: "profile" });
    queryClient.setQueryData(queryKeys.orders, { marker: "orders" });
    queryClient.setQueryData(queryKeys.payments, { marker: "payments" });
    queryClient.setQueryData(queryKeys.managerOverview, { marker: "manager-overview" });
    queryClient.setQueryData(queryKeys.managerStore, { marker: "manager-store" });
    queryClient.setQueryData(queryKeys.managerProductsRoot, { marker: "manager-products" });
    queryClient.setQueryData(queryKeys.managerOrdersRoot, { marker: "manager-orders" });
    queryClient.setQueryData(queryKeys.managerProductList({ page: 1 }), { marker: "list" });
    queryClient.setQueryData(queryKeys.managerOrderDetail("order-1"), { marker: "detail" });
    queryClient.setQueryData(queryKeys.adminOverview, { marker: "admin-overview" });
    queryClient.setQueryData(queryKeys.adminAnalytics(14), { marker: "admin-analytics" });
    queryClient.setQueryData(queryKeys.adminCategories, { marker: "admin-categories" });
    queryClient.setQueryData(queryKeys.adminStoreList({ page: 1 }), { marker: "admin-stores" });
    queryClient.setQueryData(queryKeys.aiConversations, { marker: "ai-conversations" });
    queryClient.setQueryData(queryKeys.categories, { marker: "categories" });
    queryClient.setQueryData(["public", "catalogue"], { marker: "keep" });

    const fetchMock = stubFetch((url) => {
      if (url === "/api/auth/logout") return okEnvelope({ loggedOut: true });
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    renderProvider(queryClient, manager);

    expect(screen.getByTestId("status")).toHaveTextContent("authenticated");
    expect(fetchMock).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Sign out" }));

    await waitFor(() => {
      expect(screen.getByTestId("status")).toHaveTextContent("unauthenticated");
    });
    expect(screen.getByTestId("authenticated")).toHaveTextContent("false");
    expect(screen.getByTestId("user")).toHaveTextContent("guest");

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[0]).toBe("/api/auth/logout");
    const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(init.method).toBe("POST");
    expect(requestBody(init)).toEqual({});

    expect(queryClient.getQueryData(queryKeys.cart)).toBeUndefined();
    expect(queryClient.getQueryData(queryKeys.profile)).toBeUndefined();
    expect(queryClient.getQueryData(queryKeys.orders)).toBeUndefined();
    expect(queryClient.getQueryData(queryKeys.payments)).toBeUndefined();
    expect(queryClient.getQueryData(queryKeys.managerOverview)).toBeUndefined();
    expect(queryClient.getQueryData(queryKeys.managerStore)).toBeUndefined();
    expect(queryClient.getQueryData(queryKeys.managerProductsRoot)).toBeUndefined();
    expect(queryClient.getQueryData(queryKeys.managerOrdersRoot)).toBeUndefined();
    expect(queryClient.getQueryData(queryKeys.managerProductList({ page: 1 }))).toBeUndefined();
    expect(queryClient.getQueryData(queryKeys.managerOrderDetail("order-1"))).toBeUndefined();
    expect(queryClient.getQueryData(queryKeys.adminOverview)).toBeUndefined();
    expect(queryClient.getQueryData(queryKeys.adminAnalytics(14))).toBeUndefined();
    expect(queryClient.getQueryData(queryKeys.adminCategories)).toBeUndefined();
    expect(queryClient.getQueryData(queryKeys.adminStoreList({ page: 1 }))).toBeUndefined();
    expect(queryClient.getQueryData(queryKeys.aiConversations)).toBeUndefined();
    // Public category options are shared across sessions and intentionally kept.
    expect(queryClient.getQueryData(queryKeys.categories)).toEqual({ marker: "categories" });
    expect(queryClient.getQueryData(["public", "catalogue"])).toEqual({ marker: "keep" });
  });

  it("clears the local session even when the logout request fails", async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new TypeError("network down");
      }),
    );

    renderProvider(createClient(), manager);
    await user.click(screen.getByRole("button", { name: "Sign out" }));

    await waitFor(() => {
      expect(screen.getByTestId("status")).toHaveTextContent("unauthenticated");
    });
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("clears private caches when the signed-in account changes", async () => {
    const user = userEvent.setup();
    const queryClient = createClient();
    queryClient.setQueryData(queryKeys.auth, manager);
    queryClient.setQueryData(queryKeys.cart, { marker: "manager-cart" });
    queryClient.setQueryData(queryKeys.orders, { marker: "manager-orders" });
    queryClient.setQueryData(queryKeys.managerStore, { marker: "manager-store" });
    queryClient.setQueryData(queryKeys.managerOverview, { marker: "manager-overview" });
    queryClient.setQueryData(queryKeys.managerProductDetail("product-1"), { marker: "product" });
    queryClient.setQueryData(queryKeys.managerOrderDetail("order-1"), { marker: "order" });
    queryClient.setQueryData(queryKeys.adminOverview, { marker: "admin-overview" });
    queryClient.setQueryData(queryKeys.adminTransactionsRoot, { marker: "admin-transactions" });
    queryClient.setQueryData(queryKeys.aiConversations, { marker: "ai" });

    renderProvider(queryClient, manager);
    await user.click(screen.getByRole("button", { name: "Switch account" }));

    expect(screen.getByTestId("user")).toHaveTextContent("Other Shopper (customer)");
    expect(queryClient.getQueryData(queryKeys.cart)).toBeUndefined();
    expect(queryClient.getQueryData(queryKeys.orders)).toBeUndefined();
    expect(queryClient.getQueryData(queryKeys.managerStore)).toBeUndefined();
    expect(queryClient.getQueryData(queryKeys.managerOverview)).toBeUndefined();
    expect(queryClient.getQueryData(queryKeys.managerProductDetail("product-1"))).toBeUndefined();
    expect(queryClient.getQueryData(queryKeys.managerOrderDetail("order-1"))).toBeUndefined();
    expect(queryClient.getQueryData(queryKeys.adminOverview)).toBeUndefined();
    expect(queryClient.getQueryData(queryKeys.adminTransactionsRoot)).toBeUndefined();
    expect(queryClient.getQueryData(queryKeys.aiConversations)).toBeUndefined();
  });

  it("refreshes the session from the API for unseeded providers and skips it when seeded", async () => {
    const user = userEvent.setup();
    let currentUser: SessionUser = manager;
    const fetchMock = stubFetch((url) => {
      if (url === "/api/auth/me") return okEnvelope({ user: currentUser });
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    renderProvider(createClient());
    await waitFor(() => {
      expect(screen.getByTestId("status")).toHaveTextContent("authenticated");
    });

    currentUser = otherCustomer;
    await user.click(screen.getByRole("button", { name: "Refresh" }));
    await waitFor(() => {
      expect(screen.getByTestId("user")).toHaveTextContent("Other Shopper (customer)");
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("does not hit the network on refreshUser when seeded, but clears locally on setUser(null)", async () => {
    const user = userEvent.setup();
    const fetchMock = stubFetch(() => errorEnvelope(500, "UNEXPECTED", "Should not be called"));

    renderProvider(createClient(), manager);
    await user.click(screen.getByRole("button", { name: "Refresh" }));
    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.getByTestId("status")).toHaveTextContent("authenticated");

    await user.click(screen.getByRole("button", { name: "Clear locally" }));
    expect(screen.getByTestId("status")).toHaveTextContent("unauthenticated");
  });

  it("throws a clear error when useAuth is used outside the provider", () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});

    expect(() => render(<Probe />)).toThrow("useAuth must be used within an <AuthProvider>.");

    consoleError.mockRestore();
  });
});
