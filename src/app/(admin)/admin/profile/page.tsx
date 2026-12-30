import type { Metadata } from "next";
import { Suspense } from "react";

import { AdminGate } from "@/features/admin/components/admin-gate";
import { AdminProfileView } from "@/features/admin/components/admin-profile-view";
import { ProfileSkeleton } from "@/features/profile/components/profile-skeleton";
import { ROUTES } from "@/lib/routes";

export const metadata: Metadata = {
  title: "Admin profile",
  description: "Manage your NityoBazar administrator account details and password.",
  robots: { index: false, follow: false },
};

/** Administrator account profile and password settings. */
export default function AdminProfilePage() {
  return (
    <Suspense fallback={<ProfileSkeleton />}>
      <AdminGate nextPath={ROUTES.adminProfile}>
        <AdminProfileView />
      </AdminGate>
    </Suspense>
  );
}
