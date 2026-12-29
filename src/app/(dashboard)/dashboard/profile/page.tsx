import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { DataError } from "@/features/catalogue/components/data-error";
import { ProfileSkeleton } from "@/features/profile/components/profile-skeleton";
import { ProfileView } from "@/features/profile/components/profile-view";
import { getServerSession } from "@/lib/catalogue";
import { buildLoginHref, ROUTES } from "@/lib/routes";

export const metadata: Metadata = {
  title: "Profile & settings",
  description: "Manage your NityoBazar profile, password and saved delivery addresses.",
  robots: { index: false, follow: false },
};

/** Profile management for any active signed-in account. */
export default function ProfilePage() {
  return (
    <Suspense fallback={<ProfileSkeleton />}>
      <ProfileGate />
    </Suspense>
  );
}

async function ProfileGate() {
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
    redirect(buildLoginHref(ROUTES.profile));
  }

  return <ProfileView />;
}
