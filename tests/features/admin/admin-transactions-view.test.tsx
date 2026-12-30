import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AdminTransactionsView } from "@/features/admin/components/admin-transactions-view";
import { formatBDT, formatDateTime } from "@/lib/format";
import { makeAdminTransaction, makeAdminUser } from "../../fixtures/admin";
import { errorEnvelope, okEnvelope, stubFetch } from "../../helpers/fetch";
import { renderWithProviders } from "../../helpers/render";

vi.mock("next/navigation", () => ({
  usePathname: () => "/admin/transactions",
}));

const admin = makeAdminUser();

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("AdminTransactionsView", () => {
  it("shows a loading skeleton while transactions load", () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise(() => {})),
    );
    renderWithProviders(<AdminTransactionsView />, { user: admin });

    expect(document.querySelector('[aria-label="Loading administrator workspace"]')).not.toBeNull();
  });

  it("renders the payment ledger with status, method, customer, orders and formatted values", async () => {
    const cod = makeAdminTransaction();
    const online = makeAdminTransaction({
      id: "txn-2",
      transactionId: "TXN-20261229-0002",
      paymentNumber: null,
      checkoutGroup: "CHK-20261229-0002",
      orderNumbers: ["NB-20261229-0002", "NB-20261229-0003"],
      customer: { id: "user-2", name: "Rina Buyer", email: "" },
      amount: 25500,
      method: "sslcommerz",
      status: "failed",
      providerStatus: "FAILED",
      occurredAt: "2026-12-29T12:00:00.000Z",
    });
    stubFetch((url, init) => {
      if (url.startsWith("/api/admin/transactions?") && init.method === "GET") {
        return okEnvelope(
          { transactions: [cod, online] },
          { meta: { page: 1, limit: 10, total: 2, totalPages: 1 } },
        );
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    renderWithProviders(<AdminTransactionsView />, { user: admin });

    expect(
      await screen.findByRole("heading", { level: 1, name: "Transactions" }),
    ).toBeInTheDocument();
    const section = await screen.findByRole("region", { name: "Transaction ledger" });
    expect(within(section).getByRole("status")).toHaveTextContent("2 transactions found");

    const codRow = screen.getByText("TXN-20261228-0001").closest("li")!;
    expect(within(codRow).getByText("Success")).toBeInTheDocument();
    expect(within(codRow).getByText("Cash on delivery")).toBeInTheDocument();
    expect(within(codRow).getByText("Ayesha Rahman · ayesha@example.com")).toBeInTheDocument();
    expect(
      within(codRow).getByText(
        `Orders: NB-20261228-0001 · Checkout CHK-20261228-0001 · ${formatDateTime(cod.occurredAt)}`,
      ),
    ).toBeInTheDocument();
    expect(within(codRow).getByText(formatBDT(16400))).toBeInTheDocument();

    const onlineRow = screen.getByText("TXN-20261229-0002").closest("li")!;
    expect(within(onlineRow).getByText("Failed")).toBeInTheDocument();
    expect(within(onlineRow).getByText("Online payment (SSLCommerz)")).toBeInTheDocument();
    expect(within(onlineRow).getByText("Rina Buyer")).toBeInTheDocument();
    expect(
      within(onlineRow).getByText(
        `Orders: NB-20261229-0002, NB-20261229-0003 · Checkout CHK-20261229-0002 · Provider: FAILED · ${formatDateTime(online.occurredAt)}`,
      ),
    ).toBeInTheDocument();
    expect(within(onlineRow).getByText(formatBDT(25500))).toBeInTheDocument();
  });

  it("filters by search, status and method, clears filters and paginates", async () => {
    const user = userEvent.setup();
    const urls: string[] = [];
    stubFetch((url, init) => {
      if (url.startsWith("/api/admin/transactions?") && init.method === "GET") {
        urls.push(url);
        const params = new URLSearchParams(url.split("?")[1]);
        const page = Number(params.get("page"));
        return okEnvelope(
          {
            transactions: [
              makeAdminTransaction({ id: `txn-${page}`, transactionId: `TXN-PAGE-${page}` }),
            ],
          },
          { meta: { page, limit: 10, total: 25, totalPages: 3 } },
        );
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    renderWithProviders(<AdminTransactionsView />, { user: admin });

    const pagination = await screen.findByRole("navigation", { name: "Transaction pages" });
    expect(within(pagination).getByText("Page 1 of 3")).toBeInTheDocument();
    expect(within(pagination).getByRole("button", { name: "Previous" })).toBeDisabled();

    await user.click(within(pagination).getByRole("button", { name: "Next" }));
    await waitFor(() => {
      expect(within(pagination).getByText("Page 2 of 3")).toBeInTheDocument();
    });
    expect(urls[urls.length - 1]).toBe("/api/admin/transactions?page=2&limit=10");

    await user.type(screen.getByLabelText("Search transactions"), " TXN-1 ");
    await user.click(screen.getByRole("button", { name: "Search" }));
    await waitFor(() => {
      expect(urls[urls.length - 1]).toBe(
        "/api/admin/transactions?page=1&limit=10&search=TXN-1",
      );
    });

    await user.selectOptions(screen.getByLabelText("Status"), "failed");
    await waitFor(() => {
      expect(urls[urls.length - 1]).toBe(
        "/api/admin/transactions?page=1&limit=10&search=TXN-1&status=failed",
      );
    });

    await user.selectOptions(screen.getByLabelText("Method"), "sslcommerz");
    await waitFor(() => {
      expect(urls[urls.length - 1]).toBe(
        "/api/admin/transactions?page=1&limit=10&search=TXN-1&status=failed&method=sslcommerz",
      );
    });

    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    await waitFor(() => {
      expect(urls[urls.length - 1]).toBe("/api/admin/transactions?page=1&limit=10");
    });
    expect(screen.queryByRole("button", { name: "Clear filters" })).not.toBeInTheDocument();
  });

  it("shows an honest empty state for filtered and unfiltered results", async () => {
    const user = userEvent.setup();
    let hasTransaction = false;
    stubFetch((url, init) => {
      if (url.startsWith("/api/admin/transactions?") && init.method === "GET") {
        if (hasTransaction) {
          return okEnvelope(
            { transactions: [makeAdminTransaction()] },
            { meta: { page: 1, limit: 10, total: 1, totalPages: 1 } },
          );
        }
        return okEnvelope(
          { transactions: [] },
          { meta: { page: 1, limit: 10, total: 0, totalPages: 0 } },
        );
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    renderWithProviders(<AdminTransactionsView />, { user: admin });

    expect(await screen.findByText("No transactions recorded yet.")).toBeInTheDocument();

    hasTransaction = true;
    await user.type(screen.getByLabelText("Search transactions"), "none");
    await user.click(screen.getByRole("button", { name: "Search" }));
    expect(await screen.findByText("TXN-20261228-0001")).toBeInTheDocument();

    // With a filter applied but no matches, the filtered empty state renders.
    hasTransaction = false;
    await user.selectOptions(screen.getByLabelText("Status"), "refunded");
    expect(
      await screen.findByText("No transactions match these filters."),
    ).toBeInTheDocument();
    await user.click(screen.getAllByRole("button", { name: "Clear filters" })[0]!);
    expect(await screen.findByText("No transactions recorded yet.")).toBeInTheDocument();
  });

  it("shows a retryable load error and session-expired prompt", async () => {
    const user = userEvent.setup();
    let calls = 0;
    stubFetch((url, init) => {
      if (url.startsWith("/api/admin/transactions?") && init.method === "GET") {
        calls += 1;
        if (calls === 1) {
          return errorEnvelope(500, "INTERNAL_ERROR", "Ledger database is down.");
        }
        return okEnvelope(
          { transactions: [makeAdminTransaction()] },
          { meta: { page: 1, limit: 10, total: 1, totalPages: 1 } },
        );
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    renderWithProviders(<AdminTransactionsView />, { user: admin });

    expect(
      await screen.findByRole("heading", { name: "We couldn't load transactions." }),
    ).toBeInTheDocument();
    expect(screen.getByText("Ledger database is down.")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("TXN-20261228-0001")).toBeInTheDocument();
    expect(calls).toBe(2);
  });

  it("shows the session-expired login prompt on 401", async () => {
    stubFetch((url, init) => {
      if (url.startsWith("/api/admin/transactions?") && init.method === "GET") {
        return errorEnvelope(401, "UNAUTHENTICATED", "Authentication required.");
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    renderWithProviders(<AdminTransactionsView />, { user: admin });

    expect(
      await screen.findByRole("heading", { name: "Please sign in to your admin workspace." }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Log in" })).toHaveAttribute(
      "href",
      "/login?next=%2Fadmin%2Ftransactions",
    );
  });
});
