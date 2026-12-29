"use client";

import {
  ArrowRight,
  Ban,
  CircleAlert,
  CircleCheck,
  Clock,
  CreditCard,
  ExternalLink,
  ReceiptText,
  RefreshCw,
  RotateCcw,
  ShoppingBasket,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { EmptyState } from "@/components/shared/empty-state";
import { FormAlert } from "@/components/shared/form-alert";
import { Button } from "@/components/ui/button";
import { PaymentStatusBadge, OrderStatusBadge } from "@/features/orders/components/status-badges";
import { PAYMENT_METHOD_LABELS } from "@/features/orders/status";
import { usePaymentStatus, useRetryPayment } from "@/features/payments/use-payments";
import { ApiError } from "@/lib/api";
import { apiErrorMessage, isApiErrorCode } from "@/lib/auth-errors";
import { formatBDT, formatDateTime } from "@/lib/format";
import {
  buildLoginHref,
  getOrderPath,
  getPaymentResultPath,
  ROUTES,
  type PaymentOutcome,
} from "@/lib/routes";
import { cn } from "@/lib/utils";
import type { PaymentStatus } from "@/types/payments";

type PaymentResultViewProps = {
  outcome: PaymentOutcome;
  paymentNumber: string | null;
};

export function PaymentResultView({ outcome, paymentNumber }: PaymentResultViewProps) {
  const statusQuery = usePaymentStatus(paymentNumber);
  const retryPayment = useRetryPayment();
  const [retryError, setRetryError] = useState<{ message: string; code?: string } | null>(null);
  const [redirecting, setRedirecting] = useState(false);

  if (!paymentNumber) {
    return (
      <div className="container-page py-12 sm:py-16">
        <div className="mx-auto max-w-2xl rounded-3xl border border-line bg-paper px-6 py-10 shadow-soft sm:px-10">
          <EmptyState
            icon={ReceiptText}
            eyebrow="Payment status"
            title="No payment reference was provided."
            description="This page needs a payment number to look up your payment status. You can find all your payments and orders in your dashboard."
            titleAs="h1"
            actions={
              <>
                <Button asChild size="lg">
                  <Link href={ROUTES.orders}>
                    View my orders
                    <ArrowRight aria-hidden="true" />
                  </Link>
                </Button>
                <Button asChild size="lg" variant="secondary">
                  <Link href="/shop">Continue shopping</Link>
                </Button>
              </>
            }
          />
        </div>
      </div>
    );
  }

  if (statusQuery.isPending) {
    return (
      <div className="container-page py-12 sm:py-16">
        <div
          className="mx-auto max-w-2xl space-y-4 rounded-3xl border border-line bg-paper p-6 shadow-soft sm:p-10"
          aria-busy="true"
          aria-label="Checking payment status"
        >
          <div className="size-14 animate-pulse rounded-2xl bg-forest/10" />
          <div className="h-8 w-64 max-w-full animate-pulse rounded-lg bg-forest/10" />
          <div className="h-4 w-full animate-pulse rounded-lg bg-forest/10" />
          <div className="h-4 w-4/5 animate-pulse rounded-lg bg-forest/10" />
        </div>
      </div>
    );
  }

  if (statusQuery.isError) {
    const error = statusQuery.error;
    const notFound =
      (error instanceof ApiError && error.status === 404) ||
      isApiErrorCode(error, "PAYMENT_NOT_FOUND");

    if (notFound) {
      return (
        <div className="container-page py-12 sm:py-16">
          <div className="mx-auto max-w-2xl rounded-3xl border border-line bg-paper px-6 py-10 shadow-soft sm:px-10">
            <EmptyState
              icon={CircleAlert}
              eyebrow="Payment not found"
              title="We couldn't find that payment."
              description="The payment number may be incorrect, or this payment belongs to a different account. Check your orders to see the latest payment status."
              titleAs="h1"
              actions={
                <>
                  <Button asChild size="lg">
                    <Link href={ROUTES.orders}>View my orders</Link>
                  </Button>
                  <Button asChild size="lg" variant="secondary">
                    <Link href={ROUTES.dashboard}>Go to dashboard</Link>
                  </Button>
                </>
              }
            />
          </div>
        </div>
      );
    }

    const authFailure =
      (error instanceof ApiError && error.status === 401) ||
      isApiErrorCode(error, "UNAUTHENTICATED", "INVALID_ACCESS_TOKEN", "INVALID_REFRESH_TOKEN");
    if (authFailure) {
      return (
        <div className="container-page py-12 sm:py-16">
          <div className="mx-auto max-w-2xl rounded-3xl border border-line bg-paper px-6 py-10 shadow-soft sm:px-10">
            <EmptyState
              icon={CreditCard}
              eyebrow="Session expired"
              title="Please sign in to view this payment."
              description="Your session has expired. Sign in again to check the status of your payment and orders."
              titleAs="h1"
              actions={
                <Button asChild size="lg">
                  <Link href={buildLoginHref(getPaymentResultPath(outcome, paymentNumber))}>
                    Log in
                  </Link>
                </Button>
              }
            />
          </div>
        </div>
      );
    }

    return (
      <div className="container-page py-12 sm:py-16">
        <div className="mx-auto max-w-2xl rounded-3xl border border-line bg-paper px-6 py-10 text-center shadow-soft sm:px-10">
          <h1 className="text-heading text-forest">We couldn&apos;t check your payment status.</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            {apiErrorMessage(error, "The payment service is temporarily unavailable.")}
          </p>
          <Button
            type="button"
            variant="secondary"
            className="mt-5"
            onClick={() => void statusQuery.refetch()}
          >
            <RefreshCw aria-hidden="true" />
            Check again
          </Button>
        </div>
      </div>
    );
  }

  const { payment, orders } = statusQuery.data;
  const status = payment.status;
  const isPending = status === "pending";
  const isSuccess = status === "paid";
  const isRefunded = status === "refunded";
  const isFailed = status === "failed";
  const isCancelled = status === "cancelled";

  async function handleRetry() {
    if (!paymentNumber || retryPayment.isPending || redirecting) return;
    setRetryError(null);
    try {
      const result = await retryPayment.mutateAsync(paymentNumber);
      setRedirecting(true);
      window.location.assign(result.paymentUrl);
    } catch (caught) {
      const code = caught instanceof ApiError ? caught.code : undefined;
      setRetryError({ message: apiErrorMessage(caught), code });
      if (code === "PAYMENT_NOT_RETRYABLE") {
        void statusQuery.refetch();
      }
    }
  }

  const headline = isSuccess
    ? "Payment confirmed"
    : isRefunded
      ? "Payment refunded"
      : isFailed
        ? "Payment failed"
        : isCancelled
          ? "Payment cancelled"
          : "Confirming your payment";

  const eyebrow = isPending ? "Payment pending" : isSuccess ? "Payment complete" : "Payment update";

  const description = isSuccess
    ? "Your payment was verified by the server and your order is confirmed. The store will prepare it for delivery."
    : isRefunded
      ? "This payment has been refunded. Your order records show the latest refund status."
      : isFailed
        ? "The payment attempt did not complete and was not recorded as paid. Any reserved stock for this checkout was returned."
        : isCancelled
          ? "This payment was cancelled and no money was taken. Any reserved stock for this checkout was returned."
          : "We haven't received the gateway confirmation yet. If you completed the payment, this page updates automatically every few seconds. If you closed the gateway page, you can resume the payment.";

  const statusTone: Record<PaymentStatus, string> = {
    pending: "border-warning/25 bg-warning-soft text-warning",
    paid: "border-success/25 bg-success-soft text-success",
    failed: "border-danger/25 bg-danger-soft text-danger",
    cancelled: "border-line bg-cream-deep/70 text-muted",
    refunded: "border-forest/15 bg-forest-soft text-forest",
  };
  const StatusIcon = isSuccess
    ? CircleCheck
    : isRefunded
      ? RotateCcw
      : isFailed
        ? CircleAlert
        : isCancelled
          ? Ban
          : Clock;

  return (
    <div className="container-page py-10 sm:py-14">
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="rounded-3xl border border-line bg-paper p-6 shadow-soft sm:p-10">
          <div
            className={cn(
              "flex size-14 items-center justify-center rounded-2xl border",
              statusTone[status],
            )}
          >
            <StatusIcon
              className={cn("size-7", isPending && "animate-pulse")}
              aria-hidden="true"
            />
          </div>

          <p className="mt-5 text-overline uppercase text-gold-deep">{eyebrow}</p>
          <h1 className="mt-2 text-title text-forest">{headline}</h1>
          <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">{description}</p>

          {outcome !== "success" && isPending ? (
            <p className="mt-2 text-xs leading-relaxed text-muted">
              Your browser returned from the {outcome === "cancel" ? "cancellation" : "payment"} page,
              but the server makes the final decision. Only the verified gateway status below is
              authoritative.
            </p>
          ) : null}

          {retryError ? (
            <FormAlert tone={retryError.code === "PAYMENT_NOT_CONFIGURED" ? "warning" : "error"} className="mt-5">
              <p>{retryError.message}</p>
              {retryError.code === "PAYMENT_NOT_RETRYABLE" ? (
                <p className="mt-2">Check the latest status below before trying another payment.</p>
              ) : null}
            </FormAlert>
          ) : null}

          <dl className="mt-6 grid gap-x-6 gap-y-3 rounded-2xl border border-line bg-cream/45 p-4 text-sm sm:grid-cols-2 sm:p-5">
            <div>
              <dt className="text-xs font-semibold uppercase tracking-[0.1em] text-muted">
                Payment number
              </dt>
              <dd className="mt-1 break-all font-bold text-forest">{payment.paymentNumber}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-[0.1em] text-muted">
                Amount
              </dt>
              <dd className="mt-1 font-bold text-forest">{formatBDT(payment.amount)}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-[0.1em] text-muted">
                Payment method
              </dt>
              <dd className="mt-1 font-semibold text-forest">
                {PAYMENT_METHOD_LABELS[payment.method]}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-[0.1em] text-muted">
                Server status
              </dt>
              <dd className="mt-1 flex flex-wrap items-center gap-2">
                <PaymentStatusBadge status={payment.status} />
                {isPending ? (
                  <span className="text-xs text-muted" aria-live="polite">
                    Refreshing automatically…
                  </span>
                ) : null}
              </dd>
            </div>
            {payment.paidAt ? (
              <div>
                <dt className="text-xs font-semibold uppercase tracking-[0.1em] text-muted">
                  Paid at
                </dt>
                <dd className="mt-1 font-semibold text-forest">
                  {formatDateTime(payment.paidAt)}
                </dd>
              </div>
            ) : null}
            {payment.failureReason && (isFailed || isCancelled) ? (
              <div className="sm:col-span-2">
                <dt className="text-xs font-semibold uppercase tracking-[0.1em] text-muted">
                  Gateway note
                </dt>
                <dd className="mt-1 break-words text-sm text-forest">{payment.failureReason}</dd>
              </div>
            ) : null}
          </dl>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            {isPending ? (
              <>
                <Button
                  type="button"
                  size="lg"
                  loading={retryPayment.isPending || redirecting}
                  disabled={retryPayment.isPending || redirecting}
                  onClick={() => void handleRetry()}
                >
                  {retryPayment.isPending || redirecting ? null : (
                    <ExternalLink aria-hidden="true" />
                  )}
                  Continue to payment
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="lg"
                  loading={statusQuery.isFetching}
                  onClick={() => void statusQuery.refetch()}
                >
                  {statusQuery.isFetching ? null : <RefreshCw aria-hidden="true" />}
                  Check status now
                </Button>
              </>
            ) : isSuccess || isRefunded ? (
              <>
                {orders[0] ? (
                  <Button asChild size="lg">
                    <Link href={getOrderPath(orders[0].id)}>
                      View order
                      <ArrowRight aria-hidden="true" />
                    </Link>
                  </Button>
                ) : null}
                <Button asChild size="lg" variant="secondary">
                  <Link href={ROUTES.orders}>All orders</Link>
                </Button>
              </>
            ) : (
              <>
                <Button asChild size="lg">
                  <Link href={ROUTES.cart}>
                    <ShoppingBasket aria-hidden="true" />
                    Return to cart
                  </Link>
                </Button>
                <Button asChild size="lg" variant="secondary">
                  <Link href={ROUTES.orders}>View my orders</Link>
                </Button>
              </>
            )}
          </div>
        </div>

        {orders.length > 0 ? (
          <section
            aria-labelledby="payment-orders-heading"
            className="rounded-3xl border border-line bg-paper p-6 shadow-soft sm:p-8"
          >
            <h2 id="payment-orders-heading" className="text-lg font-bold tracking-[-0.02em] text-forest">
              Orders in this payment
            </h2>
            <ul className="mt-4 space-y-3">
              {orders.map((order) => (
                <li
                  key={order.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-cream/40 px-4 py-3.5"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-forest">{order.orderNumber}</p>
                    <p className="mt-0.5 text-xs text-muted">
                      {order.store?.name ?? "Store"} · {formatBDT(order.total)}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <OrderStatusBadge status={order.status} />
                    <Button asChild variant="secondary" size="sm">
                      <Link href={getOrderPath(order.id)}>View order</Link>
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <p className="text-center text-xs leading-relaxed text-muted">
          Payment status is verified on the NityoBazar server. This page never trusts the browser
          redirect alone.
          {isPending ? (
            <>
              {" "}
              <Link
                href={ROUTES.orders}
                className="font-semibold text-forest underline underline-offset-4"
              >
                Track your orders
              </Link>
            </>
          ) : null}
        </p>
      </div>
    </div>
  );
}
