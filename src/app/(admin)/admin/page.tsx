import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { AdminOnlyNotice } from "@/features/admin/components/admin-only-notice";
import { AdminSkeleton } from "@/features/admin/components/admin-skeleton";
import { AdminWorkspaceView } from "@/features/admin/components/admin-workspace";
import { DataError } from "@/features/catalogue/components/data-error";
import { getServerSession } from "@/lib/catalogue";
import { buildLoginHref, ROUTES } from "@/lib/routes";

export const metadata: Metadata = {
  title: "Admin workspace",
  description: "Review store manager applications and manage account access.",
  robots: { index: false, follow: false },
};

/** Administrator workspace: manager approval and account access management. */
export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="container-page py-10 sm:py-14">
          <AdminSkeleton />
        </div>
      }
    >
      <AdminGate />
    </Suspense>
  );
}

async function AdminGate() {
  let session;
  try {
    session = await getServerSession();
  } catch {
    return (
      <div className="container-page py-16 sm:py-20">
        <DataError
          titleAs="h1"
          title="We couldn't load the admin workspace right now."
          description="The account service is temporarily unavailable. Check your connection and try again."
          className="mx-auto max-w-2xl"
        />
      </div>
    );
  }

  if (!session) {
    redirect(buildLoginHref(ROUTES.admin));
  }

  if (session.role !== "admin") {
    return <AdminOnlyNotice user={session} />;
  }

  return <AdminWorkspaceView />;
}
