import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { DataError } from "@/features/catalogue/components/data-error";
import { ManagerOnlyNotice } from "@/features/manager/components/manager-only-notice";
import { ManagerOverviewView } from "@/features/manager/components/manager-overview";
import { ManagerSkeleton } from "@/features/manager/components/manager-skeleton";
import { getServerSession } from "@/lib/catalogue";
import { buildLoginHref, ROUTES } from "@/lib/routes";

export const metadata: Metadata = {
  title: "Manager overview",
  description: "Track your assigned store's products, inventory, orders and sales.",
  robots: { index: false, follow: false },
};

/** Store manager overview: statistics, assigned store summary and recent orders. */
export default function ManagerOverviewPage() {
  return (
    <Suspense fallback={<ManagerSkeleton />}>
      <ManagerOverviewGate />
    </Suspense>
  );
}

async function ManagerOverviewGate() {
  let session;
  try {
    session = await getServerSession();
  } catch {
    return (
      <div className="container-page py-16 sm:py-20">
        <DataError
          titleAs="h1"
          title="We couldn't load your manager workspace right now."
          description="The account service is temporarily unavailable. Check your connection and try again."
          className="mx-auto max-w-2xl"
        />
      </div>
    );
  }

  if (!session) {
    redirect(buildLoginHref(ROUTES.manager));
  }

  if (session.role !== "manager") {
    return <ManagerOnlyNotice user={session} />;
  }

  return <ManagerOverviewView />;
}
