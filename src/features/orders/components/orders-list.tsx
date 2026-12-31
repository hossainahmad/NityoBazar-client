"use client";

import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  ShoppingBasket,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DashboardHeader } from "@/features/dashboard/components/dashboard-header";
import { CancelOrderPanel } from "@/features/orders/components/cancel-order-panel";
import { OrdersListSkeleton } from "@/features/orders/components/orders-skeleton";
import {
  OrderPaymentStatusBadge,
  OrderStatusBadge,
  PaymentStatusBadge,
} from "@/features/orders/components/status-badges";
import { getPaymentMethodLabel } from "@/features/orders/status";
import { useOrdersList } from "@/features/orders/use-orders";
import { ApiError } from "@/lib/api";
import { apiErrorMessage, isApiErrorCode } from "@/lib/auth-errors";
import { formatBDT, formatDateTime } from "@/lib/format";
import { buildLoginHref, getOrderPath, ROUTES } from "@/lib/routes";
import type { CustomerOrderGroup } from "@/types/orders";

const PAGE_SIZE = 10;

function isAuthFailure(error: unknown): boolean {
  return (
    (error instanceof ApiError && error.status === 401) ||
    isApiErrorCode(error, "UNAUTHENTICATED", "INVALID_ACCESS_TOKEN", "INVALID_REFRESH_TOKEN")
  );
}

function OrdersHeader() {
  return (
    <DashboardHeader
      eyebrow="Orders"
      title="Order history"
      description="Every checkout you've placed, grouped by payment. Open an order for its timeline, or cancel while it is still pending."
      actions={
        <Button asChild size="sm">
          <Link href="/shop">
            <ShoppingBasket aria-hidden="true" />
            Continue shopping
          </Link>
        </Button>
      }
    />
  );
}

function OrderGroupCard({
  group,
  cancelling,
  onStartCancel,
  onCloseCancel,
}: {
  group: CustomerOrderGroup;
  cancelling: boolean;
  onStartCancel: (group: CustomerOrderGroup) => void;
  onCloseCancel: () => void;
}) {
  const firstOrder = group.orders[0];
  const primaryPaymentStatus = group.paymentStatus;

  return (
    <article
      aria-label={`Checkout placed ${formatDateTime(group.createdAt)}`}
      className="rounded-2xl border border-line bg-paper shadow-soft"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-5 py-4 sm:px-6">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-bold tracking-[-0.015em] text-forest">
              {formatDateTime(group.createdAt)}
            </h2>
            {group.payment ? (
              <PaymentStatusBadge status={group.payment.status} />
            ) : (
              <OrderPaymentStatusBadge status={primaryPaymentStatus} />
            )}
            <Badge variant="outline">{getPaymentMethodLabel(group.paymentMethod)}</Badge>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            {group.orders.length} {group.orders.length === 1 ? "store order" : "store orders"} ·{" "}
            {group.itemCount} {group.itemCount === 1 ? "item" : "items"} · Total{" "}
            <span className="font-bold text-forest">{formatBDT(group.total)}</span>
          </p>
        </div>

        {group.canCancel ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-danger hover:bg-danger-soft"
            disabled={cancelling}
            onClick={() => onStartCancel(group)}
          >
            <XCircle aria-hidden="true" />
            Cancel order
          </Button>
        ) : null}
      </div>

      <ul className="divide-y divide-line px-5 sm:px-6">
        {group.orders.map((order) => (
          <li
            key={order.id}
            className="flex flex-wrap items-center justify-between gap-3 py-4"
          >
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-bold text-forest">{order.orderNumber}</p>
                <OrderStatusBadge status={order.status} />
                <OrderPaymentStatusBadge status={order.paymentStatus} />
              </div>
              <p className="mt-1 text-xs leading-relaxed text-muted">
                {order.store?.name ?? "Store"} · {order.items.length}{" "}
                {order.items.length === 1 ? "item" : "items"} · {formatBDT(order.total)}
              </p>
            </div>
            <Button asChild variant="secondary" size="sm">
              <Link href={getOrderPath(order.id)} aria-label={`View order ${order.orderNumber}`}>
                View order
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          </li>
        ))}
      </ul>

      {cancelling && firstOrder ? (
        <div className="border-t border-line px-5 py-4 sm:px-6">
          <CancelOrderPanel
            orderId={firstOrder.id}
            orderNumber={
              group.orders.length === 1
                ? firstOrder.orderNumber
                : `${group.orders.length} store orders (${firstOrder.orderNumber} + more)`
            }
            scopeNote={
              group.orders.length > 1
                ? `Cancelling any store order in this checkout cancels all ${group.orders.length} orders together.`
                : "Cancelling this order cancels the whole checkout."
            }
            onClose={onCloseCancel}
          />
        </div>
      ) : null}
    </article>
  );
}

export function OrdersList({ initialPage = 1 }: { initialPage?: number }) {
  const [page, setPage] = useState(Math.max(1, Math.floor(initialPage)));
  const [cancelGroupId, setCancelGroupId] = useState<string | null>(null);
  const ordersQuery = useOrdersList(page, PAGE_SIZE);

  const header = <OrdersHeader />;

  if (ordersQuery.isPending) {
    return (
      <div className="container-page py-10 sm:py-14">
        {header}
        <div className="mt-8">
          <OrdersListSkeleton />
        </div>
      </div>
    );
  }

  if (ordersQuery.isError) {
    const error = ordersQuery.error;
    if (isAuthFailure(error)) {
      return (
        <div className="container-page py-10 sm:py-14">
          {header}
          <div className="mt-8">
            <EmptyState
              icon={ShoppingBasket}
              title="Please sign in to view your orders."
              description="Your session has expired. Sign in again to see your order history."
              titleAs="h2"
              actions={
                <Button asChild>
                  <Link href={buildLoginHref(ROUTES.orders)}>Log in</Link>
                </Button>
              }
            />
          </div>
        </div>
      );
    }

    return (
      <div className="container-page py-10 sm:py-14">
        {header}
        <div className="mt-8 rounded-3xl border border-line bg-paper px-6 py-10 text-center shadow-soft">
          <h2 className="text-heading text-forest">We couldn&apos;t load your orders.</h2>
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

  const { groups, meta } = ordersQuery.data;

  return (
    <div className="container-page py-10 sm:py-14">
      {header}

      <div className="mt-8">
        {groups.length === 0 ? (
          <EmptyState
            icon={ShoppingBasket}
            eyebrow="No orders yet"
            title="You haven't placed any orders yet."
            description="Once you check out, your orders and their delivery status will appear here."
            titleAs="h2"
            className="rounded-3xl border border-line bg-paper px-6 py-12 shadow-soft"
            actions={
              <Button asChild size="lg">
                <Link href="/shop">
                  Start shopping
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
            }
          />
        ) : (
          <>
            <div
              className="space-y-5"
              aria-busy={ordersQuery.isFetching || undefined}
            >
              {groups.map((group) => (
                <OrderGroupCard
                  key={group.checkoutGroup}
                  group={group}
                  cancelling={cancelGroupId === group.checkoutGroup}
                  onStartCancel={(target) => setCancelGroupId(target.checkoutGroup)}
                  onCloseCancel={() => setCancelGroupId(null)}
                />
              ))}
            </div>

            {meta.totalPages > 1 ? (
              <nav
                aria-label="Order history pagination"
                className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-paper px-4 py-3 shadow-soft sm:px-5"
              >
                <p className="text-xs font-medium text-muted">
                  Page {meta.page} of {meta.totalPages} · {meta.total}{" "}
                  {meta.total === 1 ? "checkout" : "checkouts"}
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() => {
                      setCancelGroupId(null);
                      setPage((current) => Math.max(1, current - 1));
                    }}
                  >
                    <ChevronLeft aria-hidden="true" />
                    Previous
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={page >= meta.totalPages}
                    onClick={() => {
                      setCancelGroupId(null);
                      setPage((current) => Math.min(meta.totalPages, current + 1));
                    }}
                  >
                    Next
                    <ChevronRight aria-hidden="true" />
                  </Button>
                </div>
              </nav>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}
