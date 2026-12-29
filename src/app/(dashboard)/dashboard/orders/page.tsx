import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { DataError } from "@/features/catalogue/components/data-error";
import { CustomerOnlyNotice } from "@/features/dashboard/components/customer-only-notice";
import { DashboardSkeleton } from "@/features/dashboard/components/dashboard-skeleton";
import { OrdersList } from "@/features/orders/components/orders-list";
import { getServerSession } from "@/lib/catalogue";
import { buildLoginHref, ROUTES } from "@/lib/routes";

export const metadata: Metadata = {
  title: "My orders",
  description: "Review your NityoBazar order history, grouped checkouts and live statuses.",
  robots: { index: false, follow: false },
};

type SearchParamsRecord = Record<string, string | string[] | undefined>;
type OrdersPageProps = PageProps<"/dashboard/orders">;

function parsePage(value: string | string[] | undefined): number {
  const raw = Array.isArray(value) ? value[0] : value;
  const parsed = raw ? Number.parseInt(raw, 10) : Number.NaN;
  return Number.isFinite(parsed) && parsed >= 1 ? parsed : 1;
}

/** Customer order history with grouped checkouts, pagination and cancellation. */
export default function OrdersPage({ searchParams }: OrdersPageProps) {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <OrdersGate searchParams={searchParams} />
    </Suspense>
  );
}

async function OrdersGate({ searchParams }: { searchParams: Promise<SearchParamsRecord> }) {
  const [query, sessionResult] = await Promise.all([
    searchParams,
    getServerSession().then(
      (session) => ({ session, failed: false as const }),
      () => ({ session: null, failed: true as const }),
    ),
  ]);

  if (sessionResult.failed) {
    return (
      <div className="container-page py-16 sm:py-20">
        <DataError
          titleAs="h1"
          title="We couldn't load your orders right now."
          description="The order service is temporarily unavailable. Check your connection and try again."
          className="mx-auto max-w-2xl"
        />
      </div>
    );
  }

  const page = parsePage(query.page);
  const session = sessionResult.session;

  if (!session) {
    const nextPath = page > 1 ? `${ROUTES.orders}?page=${page}` : ROUTES.orders;
    redirect(buildLoginHref(nextPath));
  }

  if (session.role !== "customer") {
    return <CustomerOnlyNotice user={session} />;
  }

  return <OrdersList initialPage={page} />;
}
