import type { Metadata } from "next";
import { Suspense } from "react";

import { AdminGate } from "@/features/admin/components/admin-gate";
import { AdminCategoriesView } from "@/features/admin/components/admin-categories-view";
import { AdminSkeleton } from "@/features/admin/components/admin-skeleton";
import { ROUTES } from "@/lib/routes";

export const metadata: Metadata = {
  title: "Admin categories",
  description: "Organise the NityoBazar marketplace product categories.",
  robots: { index: false, follow: false },
};

/** Administrator workspace: product category management. */
export default function AdminCategoriesPage() {
  return (
    <Suspense
      fallback={
        <div className="container-page py-10 sm:py-14">
          <AdminSkeleton />
        </div>
      }
    >
      <AdminGate nextPath={ROUTES.adminCategories}>
        <AdminCategoriesView />
      </AdminGate>
    </Suspense>
  );
}
