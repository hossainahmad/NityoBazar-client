import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { DataError } from "@/features/catalogue/components/data-error";
import { CartSkeleton } from "@/features/cart/components/cart-skeleton";
import { CartView } from "@/features/cart/components/cart-view";
import { getServerSession } from "@/lib/catalogue";
import { buildLoginHref, getDashboardPath } from "@/lib/routes";

export const metadata: Metadata = {
  title: "My Cart",
  description: "Review the items in your NityoBazar shopping cart before checkout.",
  robots: { index: false, follow: false },
};

/** Server gate for the persistent cart; only active customers have a cart. */
export default function CartPage() {
  return (
    <Suspense fallback={<CartSkeleton />}>
      <CartGate />
    </Suspense>
  );
}

async function CartGate() {
  let session;
  try {
    session = await getServerSession();
  } catch {
    return (
      <div className="container-page py-16 sm:py-20">
        <DataError
          titleAs="h1"
          title="We couldn't load your cart right now."
          description="The cart service is temporarily unavailable. Check your connection and try again."
          className="mx-auto max-w-2xl"
        />
      </div>
    );
  }

  if (!session) {
    redirect(buildLoginHref("/cart"));
  }

  if (session.role !== "customer") {
    redirect(getDashboardPath(session.role));
  }

  return <CartView />;
}
