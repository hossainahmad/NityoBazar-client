import { redirect } from "next/navigation";
import type { ReactNode } from "react";

import { AdminOnlyNotice } from "@/features/admin/components/admin-only-notice";
import { DataError } from "@/features/catalogue/components/data-error";
import { getServerSession } from "@/lib/catalogue";
import { buildLoginHref } from "@/lib/routes";

type AdminGateProps = {
  /** Route to return to after login when the visitor is signed out. */
  nextPath: string;
  children: ReactNode;
};

/**
 * Server-side administrator guard shared by every `/admin/*` page. Guests are
 * redirected to login with the intended route preserved; signed-in non-admins
 * get the friendly role notice; the Express API still enforces every request.
 */
export async function AdminGate({ nextPath, children }: AdminGateProps) {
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
    redirect(buildLoginHref(nextPath));
  }

  if (session.role !== "admin") {
    return <AdminOnlyNotice user={session} />;
  }

  return <>{children}</>;
}
