import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { DataError } from "@/features/catalogue/components/data-error";
import { CustomerOnlyNotice } from "@/features/dashboard/components/customer-only-notice";
import { DashboardSkeleton } from "@/features/dashboard/components/dashboard-skeleton";
import { OrderDetailView } from "@/features/orders/components/order-detail-view";
import { getServerSession } from "@/lib/catalogue";
import { buildLoginHref, getOrderPath } from "@/lib/routes";

export const metadata: Metadata = {
  title: "Order details",
  description: "Follow your NityoBazar order status, items, delivery address and payment.",
  robots: { index: false, follow: false },
};

type SearchParamsRecord = Record<string, string | string[] | undefined>;
type OrderDetailPageProps = PageProps<"/dashboard/orders/[id]">;

function firstParam(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? (value[0] ?? "") : (value ?? "")).trim();
}

/** Customer order detail: timeline, items, delivery address, payment and cancellation. */
export default function OrderDetailPage({ params, searchParams }: OrderDetailPageProps) {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <OrderDetailGate params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function OrderDetailGate({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<SearchParamsRecord>;
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const justPlaced = firstParam(query.placed) === "1";
  const currentPath = `${getOrderPath(id)}${justPlaced ? "?placed=1" : ""}`;

  let session;
  try {
    session = await getServerSession();
  } catch {
    return (
      <div className="container-page py-16 sm:py-20">
        <DataError
          titleAs="h1"
          title="We couldn't load this order right now."
          description="The order service is temporarily unavailable. Check your connection and try again."
          className="mx-auto max-w-2xl"
        />
      </div>
    );
  }

  if (!session) {
    redirect(buildLoginHref(currentPath));
  }

  if (session.role !== "customer") {
    return <CustomerOnlyNotice user={session} />;
  }

  return <OrderDetailView orderId={id} justPlaced={justPlaced} />;
}
