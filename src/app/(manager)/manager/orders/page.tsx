import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { DataError } from "@/features/catalogue/components/data-error";
import { ManagerOnlyNotice } from "@/features/manager/components/manager-only-notice";
import { ManagerOrdersList } from "@/features/manager/components/manager-orders-list";
import { ManagerSkeleton } from "@/features/manager/components/manager-skeleton";
import { getServerSession } from "@/lib/catalogue";
import { buildLoginHref, ROUTES } from "@/lib/routes";

export const metadata: Metadata = {
  title: "Store orders",
  description: "Review and manage every order placed at your assigned NityoBazar store.",
  robots: { index: false, follow: false },
};

type SearchParamsRecord = Record<string, string | string[] | undefined>;
type ManagerOrdersPageProps = PageProps<"/manager/orders">;

function parsePage(value: string | string[] | undefined): number {
  const raw = Array.isArray(value) ? value[0] : value;
  const parsed = raw ? Number.parseInt(raw, 10) : Number.NaN;
  return Number.isFinite(parsed) && parsed >= 1 ? parsed : 1;
}

/** Store manager order list with search, status filter and pagination. */
export default function ManagerOrdersPage({ searchParams }: ManagerOrdersPageProps) {
  return (
    <Suspense fallback={<ManagerSkeleton />}>
      <ManagerOrdersGate searchParams={searchParams} />
    </Suspense>
  );
}

async function ManagerOrdersGate({ searchParams }: { searchParams: Promise<SearchParamsRecord> }) {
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
          title="We couldn't load store orders right now."
          description="The account service is temporarily unavailable. Check your connection and try again."
          className="mx-auto max-w-2xl"
        />
      </div>
    );
  }

  const page = parsePage(query.page);
  const session = sessionResult.session;

  if (!session) {
    const nextPath = page > 1 ? `${ROUTES.managerOrders}?page=${page}` : ROUTES.managerOrders;
    redirect(buildLoginHref(nextPath));
  }

  if (session.role !== "manager") {
    return <ManagerOnlyNotice user={session} />;
  }

  return <ManagerOrdersList initialPage={page} />;
}
