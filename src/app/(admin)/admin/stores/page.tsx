import type { Metadata } from "next";
import { Suspense } from "react";

import { AdminGate } from "@/features/admin/components/admin-gate";
import { AdminSkeleton } from "@/features/admin/components/admin-skeleton";
import { AdminStoresView } from "@/features/admin/components/admin-stores-view";
import { ROUTES } from "@/lib/routes";

export const metadata: Metadata = {
  title: "Admin stores",
  description: "Create and maintain NityoBazar stores and assign store managers.",
  robots: { index: false, follow: false },
};

/** Administrator workspace: store management and manager assignment. */
export default function AdminStoresPage() {
  return (
    <Suspense
      fallback={
        <div className="container-page py-10 sm:py-14">
          <AdminSkeleton />
        </div>
      }
    >
      <AdminGate nextPath={ROUTES.adminStores}>
        <AdminStoresView />
      </AdminGate>
    </Suspense>
  );
}
