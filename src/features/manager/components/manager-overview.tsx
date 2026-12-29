"use client";

import {
  ArrowRight,
  CircleCheck,
  ClipboardList,
  Clock,
  MapPin,
  Package,
  PackagePlus,
  PackageX,
  Phone,
  ReceiptText,
  RefreshCw,
  Store,
  TriangleAlert,
  Truck,
  Wallet,
} from "lucide-react";
import Link from "next/link";

import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ManagerHeader } from "@/features/manager/components/manager-header";
import { ManagerSkeleton } from "@/features/manager/components/manager-skeleton";
import {
  OrderPaymentStatusBadge,
  OrderStatusBadge,
} from "@/features/orders/components/status-badges";
import { useManagerOverview } from "@/features/manager/use-manager";
import { ApiError } from "@/lib/api";
import { apiErrorMessage, isApiErrorCode } from "@/lib/auth-errors";
import { formatBDT, formatDateTime } from "@/lib/format";
import {
  buildLoginHref,
  getManagerOrderPath,
  getStorePath,
  ROUTES,
} from "@/lib/routes";
import type { ManagerOverview } from "@/types/manager";

function isAuthFailure(error: unknown): boolean {
  return (
    (error instanceof ApiError && error.status === 401) ||
    isApiErrorCode(error, "UNAUTHENTICATED", "INVALID_ACCESS_TOKEN", "INVALID_REFRESH_TOKEN")
  );
}

function isStoreMissing(error: unknown): boolean {
  return isApiErrorCode(error, "MANAGER_STORE_NOT_FOUND");
}

function OverviewHeader() {
  return (
    <ManagerHeader
      eyebrow="Manager workspace"
      title="Store overview"
      description="Track your assigned store's products, inventory and orders at a glance."
      actions={
        <>
          <Button asChild size="sm" variant="secondary">
            <Link href={ROUTES.managerProductNew}>
              <PackagePlus aria-hidden="true" />
              Add product
            </Link>
          </Button>
          <Button asChild size="sm">
            <Link href={ROUTES.managerOrders}>
              <ClipboardList aria-hidden="true" />
              Manage orders
            </Link>
          </Button>
        </>
      }
    />
  );
}

function buildStats(overview: ManagerOverview) {
  return [
    {
      label: "Total products",
      value: String(overview.totalProducts),
      hint: "All products in your store",
      icon: Package,
      tone: "bg-forest-soft text-forest",
    },
    {
      label: "Available products",
      value: String(overview.availableProducts),
      hint: "Active and in stock",
      icon: CircleCheck,
      tone: "bg-success-soft text-success",
    },
    {
      label: "Low stock",
      value: String(overview.lowStockProducts),
      hint: "At or below threshold",
      icon: TriangleAlert,
      tone: "bg-warning-soft text-warning",
    },
    {
      label: "Out of stock",
      value: String(overview.outOfStockProducts),
      hint: "Active with zero stock",
      icon: PackageX,
      tone: "bg-danger-soft text-danger",
    },
    {
      label: "Total orders",
      value: String(overview.totalOrders),
      hint: "Orders for your store",
      icon: ReceiptText,
      tone: "bg-forest-soft text-forest",
    },
    {
      label: "Pending orders",
      value: String(overview.pendingOrders),
      hint: "Waiting to be confirmed",
      icon: Clock,
      tone: "bg-warning-soft text-warning",
    },
    {
      label: "Completed orders",
      value: String(overview.completedOrders),
      hint: "Delivered to customers",
      icon: Truck,
      tone: "bg-success-soft text-success",
    },
    {
      label: "Total sales",
      value: formatBDT(overview.totalSales),
      hint: "Delivered order value",
      icon: Wallet,
      tone: "bg-gold-soft text-gold-deep",
    },
  ];
}

export function ManagerOverviewView() {
  const overviewQuery = useManagerOverview();

  if (overviewQuery.isPending) {
    return (
      <div className="container-page py-10 sm:py-14">
        <OverviewHeader />
        <ManagerSkeleton />
      </div>
    );
  }

  if (overviewQuery.isError) {
    const error = overviewQuery.error;

    if (isAuthFailure(error)) {
      return (
        <div className="container-page py-10 sm:py-14">
          <OverviewHeader />
          <div className="mt-8 rounded-3xl border border-line bg-paper px-6 py-10 text-center shadow-soft">
            <h2 className="text-heading text-forest">Please sign in to your manager workspace.</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Your session has expired. Sign in again to manage your store.
            </p>
            <Button asChild className="mt-5">
              <Link href={buildLoginHref(ROUTES.manager)}>Log in</Link>
            </Button>
          </div>
        </div>
      );
    }

    if (isStoreMissing(error)) {
      return (
        <div className="container-page py-10 sm:py-14">
          <OverviewHeader />
          <div className="mt-8 rounded-3xl border border-line bg-paper px-6 py-10 shadow-soft sm:px-10">
            <EmptyState
              icon={Store}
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
        <OverviewHeader />
        <div className="mt-8 rounded-3xl border border-line bg-paper px-6 py-10 text-center shadow-soft">
          <h2 className="text-heading text-forest">We couldn&apos;t load your store overview.</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            {apiErrorMessage(error, "The store service is temporarily unavailable.")}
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
        </div>
      </div>
    );
  }

  const { overview, store } = overviewQuery.data;
  const stats = buildStats(overview);

  return (
    <div className="container-page py-10 sm:py-14">
      <OverviewHeader />

      <section
        aria-labelledby="assigned-store-heading"
        className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-paper p-5 shadow-soft sm:p-6"
      >
        <div className="min-w-0">
          <p className="text-overline uppercase text-gold-deep">Assigned store</p>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <h2
              id="assigned-store-heading"
              className="text-xl font-bold tracking-[-0.02em] text-forest"
            >
              {store.name}
            </h2>
            <Badge variant={store.isActive ? "success" : "muted"}>
              {store.isActive ? "Active" : "Inactive"}
            </Badge>
          </div>
          <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs leading-relaxed text-muted">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
              {store.address}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Phone className="size-3.5 shrink-0" aria-hidden="true" />
              {store.phone}
            </span>
          </p>
          {store.openingHours ? (
            <p className="mt-1 text-xs text-muted">{store.openingHours}</p>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="secondary" size="sm">
            <Link href={ROUTES.managerStore}>My store</Link>
          </Button>
          <Button asChild variant="ghost" size="sm">
            <Link href={getStorePath(store.slug)}>View public store page</Link>
          </Button>
        </div>
      </section>

      <section
        aria-label="Store statistics"
        className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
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
            <Link href={ROUTES.managerOrders}>
              View all orders
              <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
        </div>

        {overview.recentOrders.length === 0 ? (
          <EmptyState
            icon={ReceiptText}
            title="No orders yet."
            description="When customers place orders at your store, the latest ones will show up here."
            titleAs="h3"
            className="mt-6 rounded-2xl border border-dashed border-line-strong bg-cream/40 px-4 py-8"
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
                    {order.customer.name || order.deliveryAddress.name} · {order.items.length}{" "}
                    {order.items.length === 1 ? "item" : "items"} ·{" "}
                    {formatDateTime(order.createdAt)}
                  </p>
                  <p className="mt-1 text-sm font-extrabold text-forest">
                    {formatBDT(order.total)}
                  </p>
                </div>
                <Button asChild variant="secondary" size="sm">
                  <Link
                    href={getManagerOrderPath(order.id)}
                    aria-label={`View order ${order.orderNumber}`}
                  >
                    View order
                  </Link>
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <p className="mt-5 flex items-center gap-2 text-xs leading-relaxed text-muted">
        <Store className="size-4 shrink-0 text-leaf-deep" aria-hidden="true" />
        Store statistics and order totals are always read live from the NityoBazar server.
      </p>
    </div>
  );
}
