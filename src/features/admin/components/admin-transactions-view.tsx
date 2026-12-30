"use client";

import { RefreshCw, ReceiptText, Search } from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";

import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { AdminHeader } from "@/features/admin/components/admin-header";
import { AdminSkeleton } from "@/features/admin/components/admin-skeleton";
import { useAdminTransactions } from "@/features/admin/use-admin";
import { PAYMENT_METHOD_LABELS } from "@/features/orders/status";
import { ApiError } from "@/lib/api";
import { apiErrorMessage, isApiErrorCode } from "@/lib/auth-errors";
import { formatBDT, formatDateTime } from "@/lib/format";
import { buildLoginHref, ROUTES } from "@/lib/routes";
import type {
  AdminTransactionMethodFilter,
  AdminTransactionStatus,
  AdminTransactionStatusFilter,
} from "@/types/admin";

const STATUS_OPTIONS: Array<{ value: AdminTransactionStatusFilter; label: string }> = [
  { value: "all", label: "All statuses" },
  { value: "initiated", label: "Initiated" },
  { value: "success", label: "Success" },
  { value: "failed", label: "Failed" },
  { value: "cancelled", label: "Cancelled" },
  { value: "refunded", label: "Refunded" },
];

const METHOD_OPTIONS: Array<{ value: AdminTransactionMethodFilter; label: string }> = [
  { value: "all", label: "All methods" },
  { value: "cod", label: "Cash on delivery" },
  { value: "sslcommerz", label: "Online payment (SSLCommerz)" },
];

const STATUS_BADGE: Record<
  AdminTransactionStatus,
  { label: string; variant: "warning" | "success" | "danger" | "muted" | "default" }
> = {
  initiated: { label: "Initiated", variant: "warning" },
  success: { label: "Success", variant: "success" },
  failed: { label: "Failed", variant: "danger" },
  cancelled: { label: "Cancelled", variant: "muted" },
  refunded: { label: "Refunded", variant: "default" },
};

function isAuthFailure(error: unknown): boolean {
  return (
    (error instanceof ApiError && error.status === 401) ||
    isApiErrorCode(error, "UNAUTHENTICATED", "INVALID_ACCESS_TOKEN", "INVALID_REFRESH_TOKEN")
  );
}

function TransactionsHeader() {
  return (
    <AdminHeader
      title="Transactions"
      description="Review the append-only payment ledger across cash on delivery and online payment methods."
    />
  );
}

export function AdminTransactionsView() {
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [status, setStatus] = useState<AdminTransactionStatusFilter>("all");
  const [method, setMethod] = useState<AdminTransactionMethodFilter>("all");

  const transactionsQuery = useAdminTransactions({
    page,
    limit: 10,
    q: appliedSearch || undefined,
    status,
    method,
  });

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAppliedSearch(searchInput.trim());
    setPage(1);
  }

  function clearFilters() {
    setSearchInput("");
    setAppliedSearch("");
    setStatus("all");
    setMethod("all");
    setPage(1);
  }

  if (transactionsQuery.isPending) {
    return (
      <div className="container-page py-10 sm:py-14">
        <TransactionsHeader />
        <div className="mt-8">
          <AdminSkeleton />
        </div>
      </div>
    );
  }

  if (transactionsQuery.isError) {
    const error = transactionsQuery.error;

    if (isAuthFailure(error)) {
      return (
        <div className="container-page py-10 sm:py-14">
          <TransactionsHeader />
          <div className="mt-8 rounded-3xl border border-line bg-paper px-6 py-10 text-center shadow-soft">
            <h2 className="text-heading text-forest">Please sign in to your admin workspace.</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Your session has expired. Sign in again to view transactions.
            </p>
            <Button asChild className="mt-5">
              <Link href={buildLoginHref(ROUTES.adminTransactions)}>Log in</Link>
            </Button>
          </div>
        </div>
      );
    }

    return (
      <div className="container-page py-10 sm:py-14">
        <TransactionsHeader />
        <div className="mt-8 rounded-3xl border border-line bg-paper px-6 py-10 text-center shadow-soft">
          <h2 className="text-heading text-forest">We couldn&apos;t load transactions.</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            {apiErrorMessage(error, "The admin service is temporarily unavailable.")}
          </p>
          <Button
            type="button"
            variant="secondary"
            className="mt-5"
            onClick={() => void transactionsQuery.refetch()}
          >
            <RefreshCw aria-hidden="true" />
            Try again
          </Button>
        </div>
      </div>
    );
  }

  const { transactions, meta } = transactionsQuery.data;
  const hasFilters = appliedSearch !== "" || status !== "all" || method !== "all";

  return (
    <div className="container-page py-10 sm:py-14">
      <TransactionsHeader />

      <section aria-labelledby="admin-transactions-heading" className="mt-8 space-y-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <p className="text-overline uppercase text-gold-deep">Payments</p>
            <h2
              id="admin-transactions-heading"
              className="mt-1 text-xl font-bold tracking-[-0.02em] text-forest"
            >
              Transaction ledger
            </h2>
          </div>
          <p role="status" className="text-sm text-muted">
            {meta.total} {meta.total === 1 ? "transaction" : "transactions"} found
          </p>
        </div>

        <form
          onSubmit={handleSearch}
          className="grid gap-4 rounded-2xl border border-line bg-paper p-5 shadow-soft sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_12rem_14rem_auto] lg:items-end"
        >
          <div className="space-y-1.5">
            <label htmlFor="admin-transaction-search" className="text-sm font-semibold text-forest">
              Search transactions
            </label>
            <Input
              id="admin-transaction-search"
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Transaction, order, customer or email"
              maxLength={100}
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="admin-transaction-status" className="text-sm font-semibold text-forest">
              Status
            </label>
            <Select
              id="admin-transaction-status"
              value={status}
              onChange={(event) => {
                setStatus(event.target.value as AdminTransactionStatusFilter);
                setPage(1);
              }}
            >
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-1.5">
            <label htmlFor="admin-transaction-method" className="text-sm font-semibold text-forest">
              Method
            </label>
            <Select
              id="admin-transaction-method"
              value={method}
              onChange={(event) => {
                setMethod(event.target.value as AdminTransactionMethodFilter);
                setPage(1);
              }}
            >
              {METHOD_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button type="submit">
              <Search aria-hidden="true" />
              Search
            </Button>
            {hasFilters ? (
              <Button type="button" variant="ghost" onClick={clearFilters}>
                Clear filters
              </Button>
            ) : null}
          </div>
        </form>

        {transactions.length === 0 ? (
          <div className="rounded-3xl border border-line bg-paper px-6 py-10 shadow-soft sm:px-10">
            <EmptyState
              icon={ReceiptText}
              eyebrow={hasFilters ? "No matches" : "No transactions"}
              title={
                hasFilters
                  ? "No transactions match these filters."
                  : "No transactions recorded yet."
              }
              description={
                hasFilters
                  ? "Try a different search term, status or payment method."
                  : "Payment lifecycle events will appear here as customers check out."
              }
              actions={
                hasFilters ? (
                  <Button type="button" variant="secondary" onClick={clearFilters}>
                    Clear filters
                  </Button>
                ) : undefined
              }
            />
          </div>
        ) : (
          <ul className="space-y-3">
            {transactions.map((transaction) => {
              const statusBadge = STATUS_BADGE[transaction.status] ?? {
                label: transaction.status,
                variant: "default" as const,
              };
              return (
                <li
                  key={transaction.id}
                  className="rounded-2xl border border-line bg-paper p-4 shadow-soft sm:p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="break-all font-mono text-sm font-bold text-forest">
                          {transaction.transactionId}
                        </p>
                        <Badge variant={statusBadge.variant}>{statusBadge.label}</Badge>
                        <Badge variant="outline">
                          {PAYMENT_METHOD_LABELS[transaction.method]}
                        </Badge>
                      </div>
                      <p className="mt-2 text-sm text-muted">
                        {transaction.customer.name}
                        {transaction.customer.email ? ` · ${transaction.customer.email}` : ""}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-muted">
                        {transaction.orderNumbers.length > 0
                          ? `Orders: ${transaction.orderNumbers.join(", ")}`
                          : "No linked orders"}{" "}
                        · Checkout {transaction.checkoutGroup}
                        {transaction.providerStatus
                          ? ` · Provider: ${transaction.providerStatus}`
                          : ""}{" "}
                        · {formatDateTime(transaction.occurredAt)}
                      </p>
                    </div>
                    <p className="text-lg font-extrabold tracking-[-0.02em] text-forest">
                      {formatBDT(transaction.amount)}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {meta.totalPages > 1 ? (
          <nav
            aria-label="Transaction pages"
            className="flex flex-wrap items-center justify-between gap-3 pt-1"
          >
            <p className="text-sm text-muted">
              Page {meta.page} of {meta.totalPages}
            </p>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="secondary"
                disabled={meta.page <= 1}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
              >
                Previous
              </Button>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                disabled={meta.page >= meta.totalPages}
                onClick={() => setPage((current) => Math.min(meta.totalPages, current + 1))}
              >
                Next
              </Button>
            </div>
          </nav>
        ) : null}
      </section>
    </div>
  );
}
