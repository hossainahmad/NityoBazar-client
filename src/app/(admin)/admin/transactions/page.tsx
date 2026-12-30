import type { Metadata } from "next";
import { Suspense } from "react";

import { AdminGate } from "@/features/admin/components/admin-gate";
import { AdminSkeleton } from "@/features/admin/components/admin-skeleton";
import { AdminTransactionsView } from "@/features/admin/components/admin-transactions-view";
import { ROUTES } from "@/lib/routes";

export const metadata: Metadata = {
  title: "Admin transactions",
  description: "Review the NityoBazar payment ledger across cash and online payments.",
  robots: { index: false, follow: false },
};

/** Administrator workspace: payment transaction ledger. */
export default function AdminTransactionsPage() {
  return (
    <Suspense
      fallback={
        <div className="container-page py-10 sm:py-14">
          <AdminSkeleton />
        </div>
      }
    >
      <AdminGate nextPath={ROUTES.adminTransactions}>
        <AdminTransactionsView />
      </AdminGate>
    </Suspense>
  );
}
