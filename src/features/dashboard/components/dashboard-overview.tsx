"use client";

import {
  ArrowRight,
  CircleCheck,
  CircleX,
  Clock,
  LayoutDashboard,
  Package,
  RefreshCw,
  ShoppingBasket,
} from "lucide-react";
import Link from "next/link";

import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { DashboardHeader } from "@/features/dashboard/components/dashboard-header";
import { DashboardOverviewSkeleton } from "@/features/dashboard/components/dashboard-overview-skeleton";
import {
  OrderPaymentStatusBadge,
  OrderStatusBadge,
} from "@/features/orders/components/status-badges";
import { useOrdersOverview } from "@/features/orders/use-orders";
import { ApiError } from "@/lib/api";
import { apiErrorMessage, isApiErrorCode } from "@/lib/auth-errors";
import { formatBDT, formatDateTime } from "@/lib/format";
import { buildLoginHref, getOrderPath, ROUTES } from "@/lib/routes";
import { useAuth } from "@/providers/auth-provider";

function isAuthFailure(error: unknown): boolean {
  return (
    (error instanceof ApiError && error.status === 401) ||
    isApiErrorCode(error, "UNAUTHENTICATED", "INVALID_ACCESS_TOKEN", "INVALID_REFRESH_TOKEN")
  );
}

export function DashboardOverview() {
  const { user } = useAuth();
  const overviewQuery = useOrdersOverview();
  const firstName = user?.name.trim().split(/\s+/)[0] ?? "there";

  const header = (
    <DashboardHeader
      eyebrow="Dashboard"
      title={`Welcome back, ${firstName}`}
      description="Track your active orders, see recent purchases and jump back into shopping."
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

  if (overviewQuery.isPending) {
    return (
      <div className="container-page py-10 sm:py-14">
        {header}
        <div className="mt-8">
          <DashboardOverviewSkeleton />
        </div>
      </div>
    );
  }

  if (overviewQuery.isError) {
    const error = overviewQuery.error;
    const authFailure = isAuthFailure(error);

    return (
      <div className="container-page py-10 sm:py-14">
        {header}
        <div className="mt-8 rounded-3xl border border-line bg-paper px-6 py-10 text-center shadow-soft">
          {authFailure ? (
            <>
              <h2 className="text-heading text-forest">Please sign in to view your dashboard.</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                Your session has expired. Sign in again to see your orders.
              </p>
              <Button asChild className="mt-5">
                <Link href={buildLoginHref(ROUTES.dashboard)}>Log in</Link>
              </Button>
            </>
          ) : (
            <>
              <h2 className="text-heading text-forest">
                We couldn&apos;t load your dashboard.
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                {apiErrorMessage(error, "The order service is temporarily unavailable.")}
              </p>
              <Button
                type="button"
                variant="secondary"
                className="mt-5"
                onClick={() => void overviewQuery.refetch()}
              >
                <RefreshCw aria-hidden="true" />
                Try again
              </Button>
            </>
          )}
        </div>
      </div>
    );
  }

  const overview = overviewQuery.data;
  const stats = [
    {
      label: "Total orders",
      value: overview.totalOrders,
      hint: "All orders placed",
      icon: Package,
      tone: "bg-forest-soft text-forest",
    },
    {
      label: "In progress",
      value: overview.pendingOrders,
      hint: "Active orders being prepared",
      icon: Clock,
      tone: "bg-warning-soft text-warning",
    },
    {
      label: "Delivered",
      value: overview.completedOrders,
      hint: "Completed orders",
      icon: CircleCheck,
      tone: "bg-success-soft text-success",
    },
    {
      label: "Cancelled",
      value: overview.cancelledOrders,
      hint: "Cancelled orders",
      icon: CircleX,
      tone: "bg-danger-soft text-danger",
    },
  ];

  return (
    <div className="container-page py-10 sm:py-14">
      {header}

      <section aria-label="Order statistics" className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="rounded-2xl border border-line bg-paper p-5 shadow-soft"
            >
              <span
                className={`inline-flex size-10 items-center justify-center rounded-xl ${stat.tone}`}
              >
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <p className="mt-4 text-3xl font-extrabold tracking-[-0.03em] text-forest">
                {stat.value}
              </p>
              <p className="mt-1 text-sm font-bold text-forest">{stat.label}</p>
              <p className="mt-0.5 text-xs text-muted">{stat.hint}</p>
            </div>
          );
        })}
      </section>

      <section
        aria-labelledby="recent-orders-heading"
        className="mt-8 rounded-2xl border border-line bg-paper p-5 shadow-soft sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2
            id="recent-orders-heading"
            className="text-lg font-bold tracking-[-0.02em] text-forest"
          >
            Recent orders
          </h2>
          <Button asChild variant="secondary" size="sm">
            <Link href={ROUTES.orders}>
              View all orders
              <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
        </div>

        {overview.recentOrders.length === 0 ? (
          <EmptyState
            icon={ShoppingBasket}
            title="No orders yet."
            description="When you place your first order, it will show up here with its live status and payment details."
            titleAs="h3"
            className="mt-6 rounded-2xl border border-dashed border-line-strong bg-cream/40 px-4 py-8"
            actions={
              <Button asChild>
                <Link href="/shop">Start shopping</Link>
              </Button>
            }
          />
        ) : (
          <ul className="mt-4 divide-y divide-line">
            {overview.recentOrders.map((order) => (
              <li
                key={order.id}
                className="flex flex-wrap items-center justify-between gap-4 py-4 first:pt-2 last:pb-1"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-bold text-forest">{order.orderNumber}</p>
                    <OrderStatusBadge status={order.status} />
                    <OrderPaymentStatusBadge status={order.paymentStatus} />
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-muted">
                    {order.store?.name ?? "Store"} · {order.items.length}{" "}
                    {order.items.length === 1 ? "item" : "items"} ·{" "}
                    {formatDateTime(order.createdAt)}
                  </p>
                  <p className="mt-1 text-sm font-extrabold text-forest">
                    {formatBDT(order.total)}
                  </p>
                </div>
                <Button asChild variant="secondary" size="sm">
                  <Link href={getOrderPath(order.id)} aria-label={`View order ${order.orderNumber}`}>
                    View details
                  </Link>
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {overview.totalOrders > 0 ? (
        <p className="mt-5 flex items-center gap-2 text-xs leading-relaxed text-muted">
          <LayoutDashboard className="size-4 shrink-0 text-leaf-deep" aria-hidden="true" />
          Order totals and statuses are always read live from the NityoBazar server.
        </p>
      ) : null}
    </div>
  );
}
