import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { DataError } from "@/features/catalogue/components/data-error";
import { CheckoutSkeleton } from "@/features/checkout/components/checkout-skeleton";
import { CheckoutView } from "@/features/checkout/components/checkout-view";
import { getServerSession } from "@/lib/catalogue";
import { buildLoginHref, getDashboardPath } from "@/lib/routes";

export const metadata: Metadata = {
  title: "Checkout",
  description: "Confirm your delivery address, review server-validated totals and pay securely.",
  robots: { index: false, follow: false },
};

/** Server gate for checkout: only active customer accounts can place orders. */
export default function CheckoutPage() {
  return (
    <Suspense fallback={<CheckoutSkeleton />}>
      <CheckoutGate />
    </Suspense>
  );
}

async function CheckoutGate() {
  let session;
  try {
    session = await getServerSession();
  } catch {
    return (
      <div className="container-page py-16 sm:py-20">
        <DataError
          titleAs="h1"
          title="We couldn't load checkout right now."
          description="The checkout service is temporarily unavailable. Check your connection and try again."
          className="mx-auto max-w-2xl"
        />
      </div>
    );
  }

  if (!session) {
    redirect(buildLoginHref("/checkout"));
  }

  if (session.role !== "customer") {
    redirect(getDashboardPath(session.role));
  }

  return <CheckoutView />;
}
