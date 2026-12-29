import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { DataError } from "@/features/catalogue/components/data-error";
import { ManagerOnlyNotice } from "@/features/manager/components/manager-only-notice";
import { ManagerProfileView } from "@/features/manager/components/manager-profile-view";
import { ProfileSkeleton } from "@/features/profile/components/profile-skeleton";
import { getServerSession } from "@/lib/catalogue";
import { buildLoginHref, ROUTES } from "@/lib/routes";

export const metadata: Metadata = {
  title: "Manager profile",
  description: "Manage your NityoBazar store manager account details and password.",
  robots: { index: false, follow: false },
};

/** Store manager account profile and password settings. */
export default function ManagerProfilePage() {
  return (
    <Suspense fallback={<ProfileSkeleton />}>
      <ManagerProfileGate />
    </Suspense>
  );
}

async function ManagerProfileGate() {
  let session;
  try {
    session = await getServerSession();
  } catch {
    return (
      <div className="container-page py-16 sm:py-20">
        <DataError
          titleAs="h1"
          title="We couldn't load your profile right now."
          description="The account service is temporarily unavailable. Check your connection and try again."
          className="mx-auto max-w-2xl"
        />
      </div>
    );
  }

  if (!session) {
    redirect(buildLoginHref(ROUTES.managerProfile));
  }

  if (session.role !== "manager") {
    return <ManagerOnlyNotice user={session} />;
  }

  return <ManagerProfileView />;
}
