import type { Metadata } from "next";
import { Suspense } from "react";

import { AdminGate } from "@/features/admin/components/admin-gate";
import { AdminOverviewView } from "@/features/admin/components/admin-overview";
import { AdminSkeleton } from "@/features/admin/components/admin-skeleton";
import { ROUTES } from "@/lib/routes";

export const metadata: Metadata = {
  title: "Admin overview",
  description: "Monitor NityoBazar accounts, catalogue health, orders and sales analytics.",
  robots: { index: false, follow: false },
};

/** Administrator overview: platform statistics, recent orders and analytics charts. */
export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="container-page py-10 sm:py-14">
          <AdminSkeleton />
        </div>
      }
    >
      <AdminGate nextPath={ROUTES.admin}>
        <AdminOverviewView />
      </AdminGate>
    </Suspense>
  );
}
