import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { DataError } from "@/features/catalogue/components/data-error";
import { ManagerOnlyNotice } from "@/features/manager/components/manager-only-notice";
import { ManagerProductForm } from "@/features/manager/components/manager-product-form";
import { ManagerSkeleton } from "@/features/manager/components/manager-skeleton";
import { getServerSession } from "@/lib/catalogue";
import { buildLoginHref, getManagerProductEditPath } from "@/lib/routes";

export const metadata: Metadata = {
  title: "Edit product",
  description: "Update the details and pricing of a product in your assigned store.",
  robots: { index: false, follow: false },
};

type EditProductPageProps = PageProps<"/manager/products/[id]/edit">;

/** Store manager edit-product form. */
export default function ManagerProductEditPage({ params }: EditProductPageProps) {
  return (
    <Suspense fallback={<ManagerSkeleton />}>
      <ManagerProductEditGate params={params} />
    </Suspense>
  );
}

async function ManagerProductEditGate({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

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
    redirect(buildLoginHref(getManagerProductEditPath(id)));
  }

  if (session.role !== "manager") {
    return <ManagerOnlyNotice user={session} />;
  }

  return <ManagerProductForm productId={id} />;
}
