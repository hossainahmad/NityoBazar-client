import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { DataError } from "@/features/catalogue/components/data-error";
import { ManagerOnlyNotice } from "@/features/manager/components/manager-only-notice";
import { ManagerProductForm } from "@/features/manager/components/manager-product-form";
import { ManagerSkeleton } from "@/features/manager/components/manager-skeleton";
import { getServerSession } from "@/lib/catalogue";
import { buildLoginHref, ROUTES } from "@/lib/routes";

export const metadata: Metadata = {
  title: "Add product",
  description: "Add a new product to your assigned NityoBazar store.",
  robots: { index: false, follow: false },
};

/** Store manager add-product form. */
export default function ManagerProductNewPage() {
  return (
    <Suspense fallback={<ManagerSkeleton />}>
      <ManagerProductNewGate />
    </Suspense>
  );
}

async function ManagerProductNewGate() {
  let session;
  try {
    session = await getServerSession();
  } catch {
    return (
      <div className="container-page py-16 sm:py-20">
        <DataError
          titleAs="h1"
          title="We couldn't load the product form right now."
          description="The account service is temporarily unavailable. Check your connection and try again."
          className="mx-auto max-w-2xl"
        />
      </div>
    );
  }

  if (!session) {
    redirect(buildLoginHref(ROUTES.managerProductNew));
  }

  if (session.role !== "manager") {
    return <ManagerOnlyNotice user={session} />;
  }

  return <ManagerProductForm />;
}
