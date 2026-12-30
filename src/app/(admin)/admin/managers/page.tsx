import type { Metadata } from "next";
import { Suspense } from "react";

import { AdminGate } from "@/features/admin/components/admin-gate";
import { AdminManagersView } from "@/features/admin/components/admin-managers-view";
import { AdminSkeleton } from "@/features/admin/components/admin-skeleton";
import { ROUTES } from "@/lib/routes";

export const metadata: Metadata = {
  title: "Admin managers",
  description: "Review store manager applications and manage account access.",
  robots: { index: false, follow: false },
};

/** Administrator workspace: manager approval and account access management. */
export default function AdminManagersPage() {
  return (
    <Suspense
      fallback={
        <div className="container-page py-10 sm:py-14">
          <AdminSkeleton />
        </div>
      }
    >
      <AdminGate nextPath={ROUTES.adminManagers}>
        <AdminManagersView />
      </AdminGate>
    </Suspense>
  );
}
