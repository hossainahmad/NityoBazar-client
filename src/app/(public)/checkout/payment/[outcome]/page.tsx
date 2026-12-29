import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";

import { DataError } from "@/features/catalogue/components/data-error";
import { PaymentResultSkeleton } from "@/features/payments/components/payment-result-skeleton";
import { PaymentResultView } from "@/features/payments/components/payment-result-view";
import { getServerSession } from "@/lib/catalogue";
import {
  buildLoginHref,
  getDashboardPath,
  getPaymentResultPath,
  type PaymentOutcome,
} from "@/lib/routes";

export const metadata: Metadata = {
  title: "Payment status",
  description: "Check the server-verified status of your NityoBazar online payment.",
  robots: { index: false, follow: false },
};

type SearchParamsRecord = Record<string, string | string[] | undefined>;
type PaymentResultPageProps = PageProps<"/checkout/payment/[outcome]">;

const OUTCOMES: readonly PaymentOutcome[] = ["success", "fail", "cancel"];

function parseOutcome(value: string): PaymentOutcome | null {
  return OUTCOMES.includes(value as PaymentOutcome) ? (value as PaymentOutcome) : null;
}

function firstParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0]?.trim() ?? "";
  return value?.trim() ?? "";
}

/** Payment result page reached from SSLCommerz redirect callbacks; status is always re-checked with the API. */
export default function PaymentResultPage({ params, searchParams }: PaymentResultPageProps) {
  return (
    <Suspense fallback={<PaymentResultSkeleton />}>
      <PaymentResultGate params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function PaymentResultGate({
  params,
  searchParams,
}: {
  params: Promise<{ outcome: string }>;
  searchParams: Promise<SearchParamsRecord>;
}) {
  const [{ outcome: rawOutcome }, query] = await Promise.all([params, searchParams]);
  const outcome = parseOutcome(rawOutcome);
  if (!outcome) notFound();

  const paymentNumber = firstParam(query.payment) || null;
  const currentPath = getPaymentResultPath(outcome, paymentNumber);

  let session;
  try {
    session = await getServerSession();
  } catch {
    return (
      <div className="container-page py-16 sm:py-20">
        <DataError
          titleAs="h1"
          title="We couldn't load this payment right now."
          description="The payment service is temporarily unavailable. Check your connection and try again."
          className="mx-auto max-w-2xl"
        />
      </div>
    );
  }

  if (!session) {
    redirect(buildLoginHref(currentPath));
  }

  if (session.role !== "customer") {
    redirect(getDashboardPath(session.role));
  }

  return <PaymentResultView outcome={outcome} paymentNumber={paymentNumber} />;
}
