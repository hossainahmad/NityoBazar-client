"use client";

import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ReceiptText,
  RefreshCw,
  Search,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { ManagerHeader } from "@/features/manager/components/manager-header";
import { ManagerSkeleton } from "@/features/manager/components/manager-skeleton";
import {
  OrderPaymentStatusBadge,
  OrderStatusBadge,
} from "@/features/orders/components/status-badges";
import { getOrderStatusMeta, PAYMENT_METHOD_LABELS } from "@/features/orders/status";
import { useManagerOrders } from "@/features/manager/use-manager";
import { ApiError } from "@/lib/api";
import { apiErrorMessage, isApiErrorCode } from "@/lib/auth-errors";
import { formatBDT, formatDateTime } from "@/lib/format";
import {
  buildLoginHref,
  getManagerOrderPath,
  ROUTES,
} from "@/lib/routes";
import {
  MANAGER_ORDER_STATUS_FILTERS,
  type ManagerOrder,
  type ManagerOrderStatusFilter,
} from "@/types/manager";

const PAGE_SIZE = 10;

function isAuthFailure(error: unknown): boolean {
  return (
    (error instanceof ApiError && error.status === 401) ||
    isApiErrorCode(error, "UNAUTHENTICATED", "INVALID_ACCESS_TOKEN", "INVALID_REFRESH_TOKEN")
  );
}

function isStoreMissing(error: unknown): boolean {
  return isApiErrorCode(error, "MANAGER_STORE_NOT_FOUND");
}

function OrdersHeader() {
  return (
    <ManagerHeader
      eyebrow="Manager workspace"
      title="Orders"
      description="Review every order placed at your store, then confirm, process and deliver orders through their lifecycle."
    />
  );
}

function OrderCard({ order }: { order: ManagerOrder }) {
  const customerName = order.customer.name || order.deliveryAddress.name;
  const detailHref = getManagerOrderPath(order.id);

  return (
    <article
      aria-label={`Order ${order.orderNumber}`}
      className="rounded-2xl border border-line bg-paper p-4 shadow-soft sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="break-all text-base font-bold tracking-[-0.015em] text-forest">
              {order.orderNumber}
            </h2>
            <OrderStatusBadge status={order.status} />
            <OrderPaymentStatusBadge status={order.paymentStatus} />
            <Badge variant="outline">{PAYMENT_METHOD_LABELS[order.paymentMethod]}</Badge>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            Placed {formatDateTime(order.createdAt)} · {order.items.length}{" "}
            {order.items.length === 1 ? "item" : "items"}
          </p>
          <div className="mt-2.5 rounded-xl border border-line bg-cream/40 px-3 py-2 text-xs leading-relaxed">
            <p className="font-semibold text-forest">
              {customerName}
              {order.customer.email ? (
                <span className="ml-1.5 break-all font-normal text-muted">
                  {order.customer.email}
                </span>
              ) : null}
            </p>
            <p className="mt-0.5 text-muted">
              Deliver to {order.deliveryAddress.name} · {order.deliveryAddress.phone}
            </p>
          </div>
        </div>

        <div className="flex flex-col items-start gap-2 sm:items-end">
          <p className="text-lg font-extrabold tracking-[-0.02em] text-forest">
            {formatBDT(order.total)}
          </p>
          <Button asChild variant="secondary" size="sm">
            <Link href={detailHref} aria-label={`View order ${order.orderNumber}`}>
              View order
              <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </div>
    </article>
  );
}

export function ManagerOrdersList({ initialPage = 1 }: { initialPage?: number }) {
  const [page, setPage] = useState(Math.max(1, Math.floor(initialPage)));
  const [searchInput, setSearchInput] = useState("");
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<ManagerOrderStatusFilter>("all");

  const ordersQuery = useManagerOrders({
    page,
    limit: PAGE_SIZE,
    q: q.trim() === "" ? undefined : q.trim(),
    status,
  });

  const hasFilters = q.trim() !== "" || status !== "all";

  function clearFilters() {
    setSearchInput("");
    setQ("");
    setStatus("all");
    setPage(1);
  }

  function applySearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setQ(searchInput);
    setPage(1);
  }

  if (ordersQuery.isPending) {
    return (
      <div className="container-page py-10 sm:py-14">
        <OrdersHeader />
        <div className="mt-8">
          <ManagerSkeleton />
        </div>
      </div>
    );
  }

  if (ordersQuery.isError) {
    const error = ordersQuery.error;

    if (isAuthFailure(error)) {
      return (
        <div className="container-page py-10 sm:py-14">
          <OrdersHeader />
          <div className="mx-auto mt-8 max-w-xl rounded-3xl border border-line bg-paper px-6 py-10 text-center shadow-soft">
            <h2 className="text-heading text-forest">Please sign in to manage orders.</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Your session has expired. Sign in again to view your store&apos;s orders.
            </p>
            <Button asChild className="mt-5">
              <Link href={buildLoginHref(ROUTES.managerOrders)}>Log in</Link>
            </Button>
          </div>
        </div>
      );
    }

    if (isStoreMissing(error)) {
      return (
        <div className="container-page py-10 sm:py-14">
          <OrdersHeader />
          <div className="mt-8 rounded-3xl border border-line bg-paper px-6 py-10 shadow-soft sm:px-10">
            <EmptyState
              icon={ReceiptText}
              eyebrow="Store assignment pending"
              title="No store assigned yet"
              description="No store is assigned to your manager account yet. Please contact an administrator."
              titleAs="h2"
              actions={
                <Button asChild variant="secondary">
                  <Link href={ROUTES.managerProfile}>View profile</Link>
                </Button>
              }
            />
          </div>
        </div>
      );
    }

    return (
      <div className="container-page py-10 sm:py-14">
        <OrdersHeader />
        <div className="mx-auto mt-8 max-w-xl rounded-3xl border border-line bg-paper px-6 py-10 text-center shadow-soft">
          <h2 className="text-heading text-forest">We couldn&apos;t load store orders.</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            {apiErrorMessage(error, "The order service is temporarily unavailable.")}
          </p>
          <Button
            type="button"
            variant="secondary"
            className="mt-5"
            onClick={() => void ordersQuery.refetch()}
          >
            <RefreshCw aria-hidden="true" />
            Try again
          </Button>
        </div>
      </div>
    );
  }

  const { orders, meta } = ordersQuery.data;

  return (
    <div className="container-page py-10 sm:py-14">
      <OrdersHeader />

      <form
        onSubmit={applySearch}
        aria-label="Order filters"
        className="mt-8 grid gap-3 rounded-2xl border border-line bg-paper p-4 shadow-soft sm:grid-cols-[minmax(0,1fr)_13rem_auto] sm:items-end"
      >
        <div className="space-y-1.5">
          <label htmlFor="manager-order-search" className="block text-sm font-semibold text-forest">
            Search orders
          </label>
          <Input
            id="manager-order-search"
            type="search"
            placeholder="Order number, customer name, phone or email"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="manager-order-status" className="block text-sm font-semibold text-forest">
            Order status
          </label>
          <Select
            id="manager-order-status"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as ManagerOrderStatusFilter);
              setPage(1);
            }}
          >
            {MANAGER_ORDER_STATUS_FILTERS.map((option) => (
              <option key={option} value={option}>
                {option === "all" ? "All statuses" : getOrderStatusMeta(option).label}
              </option>
            ))}
          </Select>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button type="submit" size="sm">
            <Search aria-hidden="true" />
            Search
          </Button>
          {hasFilters ? (
            <Button type="button" size="sm" variant="ghost" onClick={clearFilters}>
              Clear filters
            </Button>
          ) : null}
        </div>
      </form>

      <div className="mt-6">
        {orders.length === 0 ? (
          <EmptyState
            icon={ReceiptText}
            eyebrow={hasFilters ? "No matches" : "No orders yet"}
            title={
              hasFilters ? "No orders match these filters." : "Your store hasn't received any orders yet."
            }
            description={
              hasFilters
                ? "Try a different search term or status filter, or clear the filters to see every order."
                : "When customers place orders at your store, they'll appear here for you to confirm and fulfil."
            }
            titleAs="h2"
            className="rounded-3xl border border-line bg-paper px-6 py-12 shadow-soft"
            actions={
              hasFilters ? (
                <Button type="button" variant="secondary" onClick={clearFilters}>
                  Clear filters
                </Button>
              ) : (
                <Button asChild variant="secondary">
                  <Link href={ROUTES.managerStore}>Go to my store</Link>
                </Button>
              )
            }
          />
        ) : (
          <div className="space-y-4" aria-busy={ordersQuery.isFetching || undefined}>
            {orders.map((order) => (
              <OrderCard key={order.id} order={order} />
            ))}
          </div>
        )}

        {meta.totalPages > 1 ? (
          <nav
            aria-label="Orders pagination"
            className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-paper px-4 py-3 shadow-soft sm:px-5"
          >
            <p className="text-xs font-medium text-muted">
              Page {meta.page} of {meta.totalPages} · {meta.total}{" "}
              {meta.total === 1 ? "order" : "orders"}
            </p>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
              >
                <ChevronLeft aria-hidden="true" />
                Previous
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={page >= meta.totalPages}
                onClick={() => setPage((current) => Math.min(meta.totalPages, current + 1))}
              >
                Next
                <ChevronRight aria-hidden="true" />
              </Button>
            </div>
          </nav>
        ) : null}
      </div>
    </div>
  );
}
