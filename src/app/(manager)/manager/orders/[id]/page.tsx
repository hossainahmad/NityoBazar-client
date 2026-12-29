import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { DataError } from "@/features/catalogue/components/data-error";
import { ManagerOnlyNotice } from "@/features/manager/components/manager-only-notice";
import { ManagerOrderDetail } from "@/features/manager/components/manager-order-detail";
import { ManagerSkeleton } from "@/features/manager/components/manager-skeleton";
import { getServerSession } from "@/lib/catalogue";
import { buildLoginHref, getManagerOrderPath } from "@/lib/routes";

export const metadata: Metadata = {
  title: "Order details",
  description: "Manage an order placed at your assigned NityoBazar store.",
  robots: { index: false, follow: false },
};

type ManagerOrderDetailPageProps = PageProps<"/manager/orders/[id]">;

/** Store manager order detail with lifecycle actions and cancellation. */
export default function ManagerOrderDetailPage({ params }: ManagerOrderDetailPageProps) {
  return (
    <Suspense fallback={<ManagerSkeleton />}>
      <ManagerOrderDetailGate params={params} />
    </Suspense>
  );
}

async function ManagerOrderDetailGate({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  let session;
  try {
    session = await getServerSession();
  } catch {
    return (
      <div className="container-page py-16 sm:py-20">
        <DataError
          titleAs="h1"
          title="We couldn't load this order right now."
          description="The account service is temporarily unavailable. Check your connection and try again."
          className="mx-auto max-w-2xl"
        />
      </div>
    );
  }

  if (!session) {
    redirect(buildLoginHref(getManagerOrderPath(id)));
  }

  if (session.role !== "manager") {
    return <ManagerOnlyNotice user={session} />;
  }

  return <ManagerOrderDetail orderId={id} />;
}
