import { ShieldAlert, ShieldCheck, Store } from "lucide-react";
import Link from "next/link";

import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/lib/routes";
import type { SessionUser } from "@/types/auth";

/** Friendly notice shown when a signed-in non-customer opens a customer-only screen. */
export function CustomerOnlyNotice({ user }: { user: SessionUser }) {
  const roleLabel =
    user.role === "manager" ? "store manager" : user.role === "admin" ? "administrator" : "account";

  return (
    <div className="container-page py-12 sm:py-16">
      <div className="mx-auto max-w-2xl rounded-3xl border border-line bg-paper px-6 py-10 shadow-soft sm:px-10 sm:py-12">
        <EmptyState
          icon={ShieldAlert}
          eyebrow="Customer accounts only"
          title="This dashboard is for NityoBazar shoppers."
          description={`You're signed in as a ${roleLabel} (${user.email}). Customer orders, cart and checkout are only available to customer accounts.`}
          titleAs="h1"
          actions={
            <>
              {user.role === "manager" ? (
                <Button asChild size="lg">
                  <Link href={ROUTES.manager}>
                    <Store aria-hidden="true" />
                    Open manager workspace
                  </Link>
                </Button>
              ) : null}
              {user.role === "admin" ? (
                <Button asChild size="lg">
                  <Link href={ROUTES.admin}>
                    <ShieldCheck aria-hidden="true" />
                    Open admin workspace
                  </Link>
                </Button>
              ) : null}
              <Button
                asChild
                size="lg"
                variant={user.role === "customer" ? "primary" : "secondary"}
              >
                <Link href={ROUTES.profile}>Manage your profile</Link>
              </Button>
              <Button asChild size="lg" variant="secondary">
                <Link href="/">Back to home</Link>
              </Button>
            </>
          }
        />
        <p className="mt-6 text-center text-xs leading-relaxed text-muted">
          {user.role === "manager"
            ? "Your store workspace is available from the button above. Profile settings are available from the link above too."
            : user.role === "admin"
              ? "Your administrator workspace is available from the button above. Profile settings are available from the link above too."
              : "Customer orders, cart and checkout are only available to customer accounts."}
        </p>
      </div>
    </div>
  );
}
