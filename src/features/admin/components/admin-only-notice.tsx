import { ShieldAlert } from "lucide-react";
import Link from "next/link";

import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { getDashboardPath, getProfilePath } from "@/lib/routes";
import type { SessionUser } from "@/types/auth";

/** Friendly notice shown when a signed-in non-admin opens the admin workspace. */
export function AdminOnlyNotice({ user }: { user: SessionUser }) {
  const roleLabel =
    user.role === "manager" ? "store manager" : user.role === "customer" ? "customer" : "account";

  return (
    <div className="container-page py-12 sm:py-16">
      <div className="mx-auto max-w-2xl rounded-3xl border border-line bg-paper px-6 py-10 shadow-soft sm:px-10 sm:py-12">
        <EmptyState
          icon={ShieldAlert}
          eyebrow="Administrators only"
          title="This workspace is for NityoBazar administrators."
          description={`You're signed in as a ${roleLabel} (${user.email}). Only administrator accounts can review manager applications, manage stores and categories, and access platform tools.`}
          titleAs="h1"
          actions={
            <>
              <Button asChild size="lg">
                <Link href={getDashboardPath(user.role)}>Go to my dashboard</Link>
              </Button>
              <Button asChild size="lg" variant="secondary">
                <Link href={getProfilePath(user.role)}>Manage your profile</Link>
              </Button>
            </>
          }
        />
        <p className="mt-6 text-center text-xs leading-relaxed text-muted">
          Administrators are provisioned by the server seed script, not by public registration.
        </p>
      </div>
    </div>
  );
}
