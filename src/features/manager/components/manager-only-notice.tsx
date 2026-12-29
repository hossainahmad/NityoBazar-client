import { ShieldAlert } from "lucide-react";
import Link from "next/link";

import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { getDashboardPath, ROUTES } from "@/lib/routes";
import type { SessionUser } from "@/types/auth";

/** Friendly notice shown when a signed-in non-manager opens the manager workspace. */
export function ManagerOnlyNotice({ user }: { user: SessionUser }) {
  const roleLabel =
    user.role === "admin" ? "administrator" : user.role === "customer" ? "customer" : "account";

  return (
    <div className="container-page py-12 sm:py-16">
      <div className="mx-auto max-w-2xl rounded-3xl border border-line bg-paper px-6 py-10 shadow-soft sm:px-10 sm:py-12">
        <EmptyState
          icon={ShieldAlert}
          eyebrow="Store managers only"
          title="This workspace is for NityoBazar store managers."
          description={`You're signed in as a ${roleLabel} (${user.email}). The manager workspace is only available to approved store manager accounts assigned to a store.`}
          titleAs="h1"
          actions={
            <>
              <Button asChild size="lg">
                <Link href={getDashboardPath(user.role)}>Go to my dashboard</Link>
              </Button>
              <Button asChild size="lg" variant="secondary">
                <Link href={ROUTES.profile}>Manage your profile</Link>
              </Button>
            </>
          }
        />
        <p className="mt-6 text-center text-xs leading-relaxed text-muted">
          Store managers are approved by an administrator and assigned to one store before the
          workspace becomes available.
        </p>
      </div>
    </div>
  );
}
