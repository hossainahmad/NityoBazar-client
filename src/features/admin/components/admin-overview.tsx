"use client";

import {
  ArrowRight,
  CircleCheck,
  Clock,
  FolderTree,
  Package,
  ReceiptText,
  RefreshCw,
  ShieldCheck,
  Store,
  Tags,
  TriangleAlert,
  UsersRound,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { AdminHeader } from "@/features/admin/components/admin-header";
import { AdminSkeleton } from "@/features/admin/components/admin-skeleton";
import { useAdminAnalytics, useAdminOverview } from "@/features/admin/use-admin";
import {
  OrderPaymentStatusBadge,
  OrderStatusBadge,
} from "@/features/orders/components/status-badges";
import { getOrderStatusMeta } from "@/features/orders/status";
import { ApiError } from "@/lib/api";
import { apiErrorMessage, isApiErrorCode } from "@/lib/auth-errors";
import { formatBDT, formatDate, formatDateTime } from "@/lib/format";
import { buildLoginHref, getStorePath, ROUTES } from "@/lib/routes";
import type { AdminAnalytics, AdminOverview } from "@/types/admin";

const ANALYTICS_RANGES = [
  { value: 7, label: "Last 7 days" },
  { value: 14, label: "Last 14 days" },
  { value: 30, label: "Last 30 days" },
] as const;

function isAuthFailure(error: unknown): boolean {
  return (
    (error instanceof ApiError && error.status === 401) ||
    isApiErrorCode(error, "UNAUTHENTICATED", "INVALID_ACCESS_TOKEN", "INVALID_REFRESH_TOKEN")
  );
}

function buildStats(overview: AdminOverview) {
  return [
    {
      label: "Total revenue",
      value: formatBDT(overview.totalRevenue),
      hint: "Delivered order value",
      icon: Wallet,
      tone: "bg-gold-soft text-gold-deep",
    },
    {
      label: "Total orders",
      value: String(overview.totalOrders),
      hint: `${overview.pendingOrders} pending`,
      icon: ReceiptText,
      tone: "bg-forest-soft text-forest",
    },
    {
      label: "Customers",
      value: String(overview.totalCustomers),
      hint: `${overview.activeCustomers} active`,
      icon: UsersRound,
      tone: "bg-forest-soft text-forest",
    },
    {
      label: "Pending managers",
      value: String(overview.pendingManagers),
      hint: `${overview.activeManagers} active managers`,
      icon: ShieldCheck,
      tone: "bg-warning-soft text-warning",
    },
    {
      label: "Active stores",
      value: String(overview.activeStores),
      hint: `${overview.totalStores} stores total`,
      icon: Store,
      tone: "bg-success-soft text-success",
    },
    {
      label: "Active products",
      value: String(overview.activeProducts),
      hint: `${overview.totalProducts} products total`,
      icon: Package,
      tone: "bg-forest-soft text-forest",
    },
    {
      label: "Low stock",
      value: String(overview.lowStockProducts),
      hint: `${overview.outOfStockProducts} out of stock`,
      icon: TriangleAlert,
      tone: "bg-warning-soft text-warning",
    },
    {
      label: "Successful transactions",
      value: String(overview.successfulTransactions),
      hint: `${overview.totalTransactions} ledger entries`,
      icon: CircleCheck,
      tone: "bg-success-soft text-success",
    },
  ];
}

function OverviewHeader() {
  return (
    <AdminHeader
      title="Platform overview"
      description="Monitor NityoBazar accounts, catalogue health, orders and sales at a glance."
      actions={
        <Button asChild size="sm" variant="secondary">
          <Link href={ROUTES.adminManagers}>
            Review managers
            <ArrowRight aria-hidden="true" />
          </Link>
        </Button>
      }
    />
  );
}

function AnalyticsSection({
  days,
  onDaysChange,
  analytics,
  isPending,
  isError,
  error,
  onRetry,
}: {
  days: number;
  onDaysChange: (days: number) => void;
  analytics: AdminAnalytics | undefined;
  isPending: boolean;
  isError: boolean;
  error: unknown;
  onRetry: () => void;
}) {
  return (
    <section aria-labelledby="analytics-heading" className="mt-8 space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-overline uppercase text-gold-deep">Analytics</p>
          <h2
            id="analytics-heading"
            className="mt-1 text-xl font-bold tracking-[-0.02em] text-forest"
          >
            Sales &amp; order trends
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <label htmlFor="admin-analytics-range" className="text-sm font-semibold text-forest">
            Time range
          </label>
          <Select
            id="admin-analytics-range"
            className="w-40"
            value={String(days)}
            onChange={(event) => onDaysChange(Number(event.target.value))}
          >
            {ANALYTICS_RANGES.map((range) => (
              <option key={range.value} value={range.value}>
                {range.label}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {isPending ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {[0, 1].map((item) => (
            <div key={item} className="rounded-2xl border border-line bg-paper p-5 shadow-soft">
              <AdminSkeleton />
            </div>
          ))}
        </div>
      ) : isError || !analytics ? (
        <div className="rounded-2xl border border-line bg-paper px-6 py-10 text-center shadow-soft">
          <h3 className="text-lg font-bold text-forest">We couldn&apos;t load analytics.</h3>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            {apiErrorMessage(error, "The analytics service is temporarily unavailable.")}
          </p>
          <Button type="button" variant="secondary" className="mt-5" onClick={onRetry}>
            <RefreshCw aria-hidden="true" />
            Try again
          </Button>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="grid gap-5 lg:grid-cols-2">
            <div className="rounded-2xl border border-line bg-paper p-5 shadow-soft sm:p-6">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-base font-bold text-forest">Revenue per day</h3>
                <p className="text-xs text-muted">
                  {formatDate(`${analytics.range.from}T00:00:00.000Z`)} –{" "}
                  {formatDate(`${analytics.range.to}T00:00:00.000Z`)}
                </p>
              </div>
              <div
                role="img"
                aria-label={`Revenue per day for the last ${analytics.range.days} days`}
                className="mt-4 h-64 w-full"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={analytics.salesByDay.map((day) => ({
                      ...day,
                      label: day.date.slice(5),
                    }))}
                    margin={{ top: 8, right: 12, bottom: 0, left: 8 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--color-line)" />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 11, fill: "var(--color-muted)" }}
                      tickLine={false}
                      axisLine={false}
                      minTickGap={16}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: "var(--color-muted)" }}
                      tickLine={false}
                      axisLine={false}
                      width={64}
                      tickFormatter={(value) => formatBDT(Number(value))}
                    />
                    <Tooltip
                      formatter={(value) => [formatBDT(Number(value)), "Revenue"]}
                      labelFormatter={(label) => `Day ${String(label)}`}
                      contentStyle={{
                        borderRadius: 12,
                        border: "1px solid var(--color-line)",
                        background: "var(--color-paper)",
                        fontSize: 12,
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="revenue"
                      stroke="var(--color-forest)"
                      strokeWidth={2.5}
                      fill="var(--color-leaf)"
                      fillOpacity={0.25}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-2xl border border-line bg-paper p-5 shadow-soft sm:p-6">
              <h3 className="text-base font-bold text-forest">Orders by status</h3>
              <div
                role="img"
                aria-label="Total orders grouped by current order status"
                className="mt-4 h-64 w-full"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={analytics.ordersByStatus.map((row) => ({
                      ...row,
                      label: getOrderStatusMeta(row.status).label,
                    }))}
                    layout="vertical"
                    margin={{ top: 4, right: 20, bottom: 0, left: 12 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--color-line)" horizontal={false} />
                    <XAxis
                      type="number"
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: "var(--color-muted)" }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      type="category"
                      dataKey="label"
                      width={104}
                      tick={{ fontSize: 11, fill: "var(--color-muted)" }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <Tooltip
                      formatter={(value) => [String(value), "Orders"]}
                      contentStyle={{
                        borderRadius: 12,
                        border: "1px solid var(--color-line)",
                        background: "var(--color-paper)",
                        fontSize: 12,
                      }}
                    />
                    <Bar dataKey="count" fill="var(--color-gold)" radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <div className="rounded-2xl border border-line bg-paper p-5 shadow-soft sm:p-6">
              <h3 className="text-base font-bold text-forest">Revenue by store</h3>
              {analytics.revenueByStore.length === 0 ? (
                <p className="mt-4 text-sm text-muted">No delivered orders in this range yet.</p>
              ) : (
                <ol className="mt-4 space-y-3">
                  {analytics.revenueByStore.map((store) => (
                    <li
                      key={store.storeId}
                      className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3 last:border-0 last:pb-0"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-forest">
                          {store.slug ? (
                            <Link
                              href={getStorePath(store.slug)}
                              className="underline decoration-line-strong underline-offset-2 hover:decoration-forest"
                            >
                              {store.name}
                            </Link>
                          ) : (
                            store.name
                          )}
                        </p>
                        <p className="text-xs text-muted">
                          {store.orders} delivered {store.orders === 1 ? "order" : "orders"}
                        </p>
                      </div>
                      <p className="text-sm font-extrabold text-forest">
                        {formatBDT(store.revenue)}
                      </p>
                    </li>
                  ))}
                </ol>
              )}
            </div>

            <div className="rounded-2xl border border-line bg-paper p-5 shadow-soft sm:p-6">
              <h3 className="text-base font-bold text-forest">Top products</h3>
              {analytics.topProducts.length === 0 ? (
                <p className="mt-4 text-sm text-muted">No delivered products in this range yet.</p>
              ) : (
                <ol className="mt-4 space-y-3">
                  {analytics.topProducts.map((product) => (
                    <li
                      key={product.productId}
                      className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3 last:border-0 last:pb-0"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-forest">{product.name}</p>
                        <p className="text-xs text-muted">{product.quantity} sold</p>
                      </div>
                      <p className="text-sm font-extrabold text-forest">
                        {formatBDT(product.revenue)}
                      </p>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export function AdminOverviewView() {
  const [days, setDays] = useState(14);
  const overviewQuery = useAdminOverview();
  const analyticsQuery = useAdminAnalytics(days);

  if (overviewQuery.isPending) {
    return (
      <div className="container-page py-10 sm:py-14">
        <OverviewHeader />
        <div className="mt-8">
          <AdminSkeleton />
        </div>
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
            <h2 className="text-heading text-forest">Please sign in to your admin workspace.</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Your session has expired. Sign in again to view platform data.
            </p>
            <Button asChild className="mt-5">
              <Link href={buildLoginHref(ROUTES.admin)}>Log in</Link>
            </Button>
          </div>
        </div>
      );
    }

    return (
      <div className="container-page py-10 sm:py-14">
        <OverviewHeader />
        <div className="mt-8 rounded-3xl border border-line bg-paper px-6 py-10 text-center shadow-soft">
          <h2 className="text-heading text-forest">We couldn&apos;t load the platform overview.</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            {apiErrorMessage(error, "The admin service is temporarily unavailable.")}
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

  const overview = overviewQuery.data;
  const stats = buildStats(overview);

  return (
    <div className="container-page py-10 sm:py-14">
      <OverviewHeader />

      <section aria-label="Platform statistics" className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="rounded-2xl border border-line bg-paper p-5 shadow-soft">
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

      <div className="mt-8 grid gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <section
          aria-labelledby="admin-recent-orders-heading"
          className="rounded-2xl border border-line bg-paper p-5 shadow-soft sm:p-6"
        >
          <h2
            id="admin-recent-orders-heading"
            className="text-lg font-bold tracking-[-0.02em] text-forest"
          >
            Recent orders
          </h2>
          {overview.recentOrders.length === 0 ? (
            <EmptyState
              icon={ReceiptText}
              title="No orders yet."
              description="When customers place orders, the latest platform orders will show up here."
              titleAs="h3"
              className="mt-5 rounded-2xl border border-dashed border-line-strong bg-cream/40 px-4 py-8"
            />
          ) : (
            <ul className="mt-4 divide-y divide-line">
              {overview.recentOrders.map((order) => (
                <li
                  key={order.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3.5 first:pt-1 last:pb-0"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-bold text-forest">{order.orderNumber}</p>
                      <OrderStatusBadge status={order.status} />
                      <OrderPaymentStatusBadge status={order.paymentStatus} />
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-muted">
                      {order.customerName}
                      {order.storeName ? ` · ${order.storeName}` : " · Unassigned store"} ·{" "}
                      {formatDateTime(order.createdAt)}
                    </p>
                  </div>
                  <p className="text-sm font-extrabold text-forest">{formatBDT(order.total)}</p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section
          aria-labelledby="admin-catalogue-health-heading"
          className="rounded-2xl border border-line bg-paper p-5 shadow-soft sm:p-6"
        >
          <div className="flex items-center gap-2">
            <FolderTree className="size-5 text-leaf-deep" aria-hidden="true" />
            <h2
              id="admin-catalogue-health-heading"
              className="text-lg font-bold tracking-[-0.02em] text-forest"
            >
              Catalogue health
            </h2>
          </div>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex items-center justify-between gap-3 border-b border-line pb-3">
              <dt className="text-muted">Active products</dt>
              <dd className="font-bold text-forest">
                {overview.activeProducts} / {overview.totalProducts}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3 border-b border-line pb-3">
              <dt className="text-muted">Low stock products</dt>
              <dd>
                <Badge variant={overview.lowStockProducts > 0 ? "warning" : "muted"}>
                  {overview.lowStockProducts}
                </Badge>
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3 border-b border-line pb-3">
              <dt className="text-muted">Out of stock products</dt>
              <dd>
                <Badge variant={overview.outOfStockProducts > 0 ? "danger" : "muted"}>
                  {overview.outOfStockProducts}
                </Badge>
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3 border-b border-line pb-3">
              <dt className="text-muted">Active categories</dt>
              <dd className="font-bold text-forest">
                {overview.activeCategories} / {overview.totalCategories}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3 border-b border-line pb-3">
              <dt className="text-muted">Pending orders</dt>
              <dd>
                <Badge variant={overview.pendingOrders > 0 ? "warning" : "muted"}>
                  {overview.pendingOrders}
                </Badge>
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted">Cancelled orders</dt>
              <dd className="font-bold text-forest">{overview.cancelledOrders}</dd>
            </div>
          </dl>
          <div className="mt-5 flex flex-wrap gap-2">
            <Button asChild size="sm" variant="secondary">
              <Link href={ROUTES.adminStores}>
                <Store aria-hidden="true" />
                Stores
              </Link>
            </Button>
            <Button asChild size="sm" variant="secondary">
              <Link href={ROUTES.adminCategories}>
                <Tags aria-hidden="true" />
                Categories
              </Link>
            </Button>
            <Button asChild size="sm" variant="secondary">
              <Link href={ROUTES.adminTransactions}>
                <ReceiptText aria-hidden="true" />
                Transactions
              </Link>
            </Button>
          </div>
        </section>
      </div>

      <AnalyticsSection
        days={days}
        onDaysChange={setDays}
        analytics={analyticsQuery.data}
        isPending={analyticsQuery.isPending}
        isError={analyticsQuery.isError}
        error={analyticsQuery.error}
        onRetry={() => void analyticsQuery.refetch()}
      />

      <p className="mt-6 flex items-center gap-2 text-xs leading-relaxed text-muted">
        <Clock className="size-4 shrink-0 text-leaf-deep" aria-hidden="true" />
        Overview counters, analytics and recent orders are read live from the NityoBazar API.
      </p>
    </div>
  );
}
