import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { DataError } from "@/features/catalogue/components/data-error";
import { ManagerOnlyNotice } from "@/features/manager/components/manager-only-notice";
import { ManagerSkeleton } from "@/features/manager/components/manager-skeleton";
import { ManagerStoreView } from "@/features/manager/components/manager-store-view";
import { getServerSession } from "@/lib/catalogue";
import { buildLoginHref, ROUTES } from "@/lib/routes";

export const metadata: Metadata = {
  title: "My store",
  description: "Manage your assigned store details, products and inventory levels.",
  robots: { index: false, follow: false },
};

/** Store manager store management: store details, product list and inline inventory. */
export default function ManagerStorePage() {
  return (
    <Suspense fallback={<ManagerSkeleton />}>
      <ManagerStoreGate />
    </Suspense>
  );
}

async function ManagerStoreGate() {
  let session;
  try {
    session = await getServerSession();
  } catch {
    return (
      <div className="container-page py-16 sm:py-20">
        <DataError
          titleAs="h1"
          title="We couldn't load your store right now."
          description="The account service is temporarily unavailable. Check your connection and try again."
          className="mx-auto max-w-2xl"
        />
      </div>
    );
  }

  if (!session) {
    redirect(buildLoginHref(ROUTES.managerStore));
  }

  if (session.role !== "manager") {
    return <ManagerOnlyNotice user={session} />;
  }

  return <ManagerStoreView />;
}
