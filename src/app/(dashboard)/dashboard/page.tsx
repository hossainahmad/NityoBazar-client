import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { DataError } from "@/features/catalogue/components/data-error";
import { CustomerOnlyNotice } from "@/features/dashboard/components/customer-only-notice";
import { DashboardOverview } from "@/features/dashboard/components/dashboard-overview";
import { DashboardSkeleton } from "@/features/dashboard/components/dashboard-skeleton";
import { getServerSession } from "@/lib/catalogue";
import { buildLoginHref } from "@/lib/routes";

export const metadata: Metadata = {
  title: "Dashboard",
  description: "Track your NityoBazar orders, recent purchases and account activity.",
  robots: { index: false, follow: false },
};

/** Customer dashboard: order statistics and recent orders. */
export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardGate />
    </Suspense>
  );
}

async function DashboardGate() {
  let session;
  try {
    session = await getServerSession();
  } catch {
    return (
      <div className="container-page py-16 sm:py-20">
        <DataError
          titleAs="h1"
          title="We couldn't load your dashboard right now."
          description="The account service is temporarily unavailable. Check your connection and try again."
          className="mx-auto max-w-2xl"
        />
      </div>
    );
  }

  if (!session) {
    redirect(buildLoginHref("/dashboard"));
  }

  if (session.role !== "customer") {
    return <CustomerOnlyNotice user={session} />;
  }

  return <DashboardOverview />;
}
