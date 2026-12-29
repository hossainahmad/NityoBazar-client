"use client";

import {
  ArrowLeft,
  ArrowRight,
  CircleCheck,
  Clock,
  CreditCard,
  ExternalLink,
  ImageOff,
  MapPin,
  Phone,
  ReceiptText,
  RefreshCw,
  ShoppingBasket,
  Store,
  Truck,
  Wallet,
  XCircle,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

import { EmptyState } from "@/components/shared/empty-state";
import { FormAlert } from "@/components/shared/form-alert";
import { Button } from "@/components/ui/button";
import { CancelOrderPanel } from "@/features/orders/components/cancel-order-panel";
import { OrderDetailSkeleton } from "@/features/orders/components/order-detail-skeleton";
import {
  OrderPaymentStatusBadge,
  OrderStatusBadge,
  PaymentStatusBadge,
} from "@/features/orders/components/status-badges";
import {
  getOrderStatusMeta,
  PAYMENT_METHOD_LABELS,
} from "@/features/orders/status";
import { useOrderDetail } from "@/features/orders/use-orders";
import { useRetryPayment } from "@/features/payments/use-payments";
import { ApiError } from "@/lib/api";
import { apiErrorMessage, isApiErrorCode } from "@/lib/auth-errors";
import { formatBDT, formatDateTime } from "@/lib/format";
import {
  buildLoginHref,
  getOrderPath,
  getPaymentResultPath,
  getStorePath,
  ROUTES,
} from "@/lib/routes";
import type { PublicPayment } from "@/types/payments";
import type { PaymentOutcome } from "@/lib/routes";

function isAuthFailure(error: unknown): boolean {
  return (
    (error instanceof ApiError && error.status === 401) ||
    isApiErrorCode(error, "UNAUTHENTICATED", "INVALID_ACCESS_TOKEN", "INVALID_REFRESH_TOKEN")
  );
}

function isNotFoundFailure(error: unknown): boolean {
  return (
    (error instanceof ApiError && error.status === 404) ||
    isApiErrorCode(error, "ORDER_NOT_FOUND")
  );
}

function paymentStatusOutcome(payment: PublicPayment): PaymentOutcome {
  if (payment.status === "failed") return "fail";
  if (payment.status === "cancelled") return "cancel";
  return "success";
}

export function OrderDetailView({
  orderId,
  justPlaced = false,
}: {
  orderId: string;
  justPlaced?: boolean;
}) {
  const detailQuery = useOrderDetail(orderId);
  const retryPayment = useRetryPayment();
  const [cancelOpen, setCancelOpen] = useState(false);
  const [retryError, setRetryError] = useState<{ message: string; code?: string } | null>(null);
  const [redirecting, setRedirecting] = useState(false);

  if (detailQuery.isPending) {
    return (
      <div className="container-page py-10 sm:py-14">
        <OrderDetailSkeleton />
      </div>
    );
  }

  if (detailQuery.isError) {
    const error = detailQuery.error;

    if (isNotFoundFailure(error)) {
      return (
        <div className="container-page py-10 sm:py-14">
          <div className="mx-auto max-w-2xl rounded-3xl border border-line bg-paper px-6 py-10 shadow-soft sm:px-10">
            <EmptyState
              icon={ReceiptText}
              eyebrow="Order not found"
              title="We couldn't find that order."
              description="The order may have been removed, or it belongs to a different account. Check your order history for your orders."
              titleAs="h1"
              actions={
                <>
                  <Button asChild size="lg">
                    <Link href={ROUTES.orders}>View my orders</Link>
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

    if (isAuthFailure(error)) {
      return (
        <div className="container-page py-10 sm:py-14">
          <div className="mx-auto max-w-2xl rounded-3xl border border-line bg-paper px-6 py-10 shadow-soft sm:px-10">
            <EmptyState
              icon={ReceiptText}
              eyebrow="Session expired"
              title="Please sign in to view this order."
              description="Your session has expired. Sign in again to see this order's details and status."
              titleAs="h1"
              actions={
                <Button asChild size="lg">
                  <Link href={buildLoginHref(getOrderPath(orderId))}>Log in</Link>
                </Button>
              }
            />
          </div>
        </div>
      );
    }

    return (
      <div className="container-page py-10 sm:py-14">
        <div className="mx-auto max-w-2xl rounded-3xl border border-line bg-paper px-6 py-10 text-center shadow-soft">
          <h1 className="text-heading text-forest">We couldn&apos;t load this order.</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            {apiErrorMessage(error, "The order service is temporarily unavailable.")}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Button
              type="button"
              variant="secondary"
              onClick={() => void detailQuery.refetch()}
            >
              <RefreshCw aria-hidden="true" />
              Try again
            </Button>
            <Button asChild variant="ghost">
              <Link href={ROUTES.orders}>Back to orders</Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const { order, payment } = detailQuery.data;
  const store = order.store;
  const canCancel = order.status === "pending";
  const placedCopy =
    order.paymentMethod === "cod"
      ? `Your order is placed. Pay ${formatBDT(order.total)} in cash when your delivery arrives.`
      : order.paymentStatus === "paid"
        ? "Your online payment is confirmed and your order is being prepared."
        : order.paymentStatus === "failed"
          ? "Your order was recorded, but the online payment failed. Follow the payment section below or cancel the order."
          : "Your order is reserved. Complete your online payment using the payment section below to confirm it.";
  const placedTone =
    order.paymentMethod === "sslcommerz" && order.paymentStatus === "failed"
      ? "warning"
      : "success";

  async function handleRetryPayment() {
    if (!payment || retryPayment.isPending || redirecting) return;
    setRetryError(null);
    try {
      const result = await retryPayment.mutateAsync(payment.paymentNumber);
      setRedirecting(true);
      window.location.assign(result.paymentUrl);
    } catch (caught) {
      const code = caught instanceof ApiError ? caught.code : undefined;
      setRetryError({ message: apiErrorMessage(caught), code });
      if (code === "PAYMENT_NOT_RETRYABLE" || code === "ORDER_NOT_AVAILABLE") {
        void detailQuery.refetch();
      }
    }
  }

  return (
    <div className="container-page py-10 sm:py-14">
      <Link
        href={ROUTES.orders}
        className="inline-flex items-center gap-1.5 rounded-lg text-sm font-semibold text-forest underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-cream"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to orders
      </Link>

      <header className="mt-5 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-overline uppercase text-gold-deep">Order details</p>
          <h1 className="mt-2 break-all text-title text-forest">{order.orderNumber}</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Placed {formatDateTime(order.createdAt)} ·{" "}
            {PAYMENT_METHOD_LABELS[order.paymentMethod]}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <OrderStatusBadge status={order.status} />
            <OrderPaymentStatusBadge status={order.paymentStatus} />
          </div>
        </div>

        {canCancel ? (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            className="text-danger"
            disabled={cancelOpen}
            onClick={() => setCancelOpen(true)}
          >
            <XCircle aria-hidden="true" />
            Cancel order
          </Button>
        ) : null}
      </header>

      {justPlaced ? (
        <FormAlert
          tone={placedTone}
          title="Order placed successfully!"
          className="mt-6"
          role="status"
        >
          <p>{placedCopy}</p>
        </FormAlert>
      ) : null}

      {cancelOpen && canCancel ? (
        <div className="mt-6">
          <CancelOrderPanel
            orderId={order.id}
            orderNumber={order.orderNumber}
            scopeNote={
              order.paymentMethod === "sslcommerz"
                ? "Any pending online payment for this checkout is cancelled together with the order."
                : "If your checkout included orders from other stores, those are cancelled together too."
            }
            onClose={() => setCancelOpen(false)}
          />
        </div>
      ) : null}

      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-6">
          <section
            aria-labelledby="order-items-heading"
            className="overflow-hidden rounded-2xl border border-line bg-paper shadow-soft"
          >
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-5 py-4 sm:px-6">
              <div className="flex min-w-0 items-start gap-3">
                <span className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-line bg-cream text-leaf-deep">
                  {store?.logoUrl ? (
                    <Image
                      src={store.logoUrl}
                      alt=""
                      width={44}
                      height={44}
                      unoptimized
                      className="size-full object-cover"
                    />
                  ) : (
                    <Store className="size-5" aria-hidden="true" />
                  )}
                </span>
                <div className="min-w-0">
                  <h2 id="order-items-heading" className="text-lg font-bold tracking-[-0.02em] text-forest">
                    {store ? (
                      <Link
                        href={getStorePath(store.slug)}
                        className="rounded-sm underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
                      >
                        {store.name}
                      </Link>
                    ) : (
                      "Store"
                    )}
                  </h2>
                  {store?.address ? (
                    <p className="mt-1 flex items-start gap-1.5 text-xs leading-relaxed text-muted">
                      <MapPin className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                      <span>{store.address}</span>
                    </p>
                  ) : null}
                  {store?.phone ? (
                    <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted">
                      <Phone className="size-3.5 shrink-0" aria-hidden="true" />
                      <span>{store.phone}</span>
                    </p>
                  ) : null}
                </div>
              </div>
              <span className="text-xs font-medium text-muted">
                {order.items.length} {order.items.length === 1 ? "item" : "items"}
              </span>
            </div>

            <ul className="divide-y divide-line px-5 sm:px-6">
              {order.items.map((item, index) => (
                <li
                  key={`${item.productId}-${index}`}
                  className="flex items-start gap-4 py-4"
                >
                  <div className="relative size-16 shrink-0 overflow-hidden rounded-xl border border-line bg-cream-deep">
                    {item.image ? (
                      <Image
                        src={item.image}
                        alt=""
                        width={64}
                        height={64}
                        unoptimized
                        className="size-full object-cover"
                      />
                    ) : (
                      <div className="flex size-full items-center justify-center text-forest/35">
                        <ImageOff className="size-6" aria-hidden="true" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold leading-snug text-forest">{item.name}</p>
                    <p className="mt-0.5 text-xs text-muted">
                      {item.quantity} × {formatBDT(item.unitPrice)} · {item.unit}
                    </p>
                    {item.unitPrice < item.regularPrice ? (
                      <p className="mt-0.5 text-xs text-muted">
                        <span className="sr-only">Regular price </span>
                        <del>{formatBDT(item.regularPrice)}</del>
                      </p>
                    ) : null}
                  </div>
                  <span className="shrink-0 text-sm font-extrabold text-forest">
                    {formatBDT(item.lineTotal)}
                  </span>
                </li>
              ))}
            </ul>

            <dl className="space-y-1.5 border-t border-line bg-cream/50 px-5 py-4 text-sm sm:px-6">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">Subtotal</dt>
                <dd className="font-semibold text-forest">{formatBDT(order.subtotal)}</dd>
              </div>
              {order.discountTotal > 0 ? (
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted">Discounts</dt>
                  <dd className="font-semibold text-success">-{formatBDT(order.discountTotal)}</dd>
                </div>
              ) : null}
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">Delivery</dt>
                <dd className="font-semibold text-forest">
                  {order.deliveryCharge === 0 ? "Free" : formatBDT(order.deliveryCharge)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-line pt-2 text-base">
                <dt className="font-bold text-forest">Order total</dt>
                <dd className="font-extrabold text-forest">{formatBDT(order.total)}</dd>
              </div>
            </dl>
          </section>

          <div className="grid gap-6 sm:grid-cols-2">
            <section className="rounded-2xl border border-line bg-paper p-5 shadow-soft sm:p-6">
              <h2 className="flex items-center gap-2 text-base font-bold tracking-[-0.015em] text-forest">
                <MapPin className="size-4 text-leaf-deep" aria-hidden="true" />
                Delivery address
              </h2>
              <div className="mt-3 space-y-1 text-sm leading-relaxed text-muted">
                <p className="font-semibold text-forest">{order.deliveryAddress.name}</p>
                <p>{order.deliveryAddress.phone}</p>
                <p>{order.deliveryAddress.address}</p>
                {order.deliveryAddress.city ? <p>{order.deliveryAddress.city}</p> : null}
                {order.deliveryAddress.note ? (
                  <p className="pt-1 text-xs">
                    <span className="font-semibold text-forest">Delivery note:</span>{" "}
                    {order.deliveryAddress.note}
                  </p>
                ) : null}
              </div>
            </section>

            <section
              aria-labelledby="order-timeline-heading"
              className="rounded-2xl border border-line bg-paper p-5 shadow-soft sm:p-6"
            >
              <h2
                id="order-timeline-heading"
                className="flex items-center gap-2 text-base font-bold tracking-[-0.015em] text-forest"
              >
                <Clock className="size-4 text-leaf-deep" aria-hidden="true" />
                Order timeline
              </h2>
              <ol className="mt-4 space-y-4">
                {order.statusHistory.map((event, index) => {
                  const meta = getOrderStatusMeta(event.status);
                  const isLast = index === order.statusHistory.length - 1;
                  return (
                    <li key={`${event.status}-${event.at}-${index}`} className="relative flex gap-3">
                      <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border border-forest/15 bg-leaf-soft text-leaf-deep">
                        <CircleCheck className="size-3.5" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-forest">
                          {meta.label}
                          {isLast ? (
                            <span className="ml-2 text-xs font-medium text-muted">Current</span>
                          ) : null}
                        </p>
                        <p className="mt-0.5 text-xs text-muted">{formatDateTime(event.at)}</p>
                        {event.note ? (
                          <p className="mt-1 text-xs leading-relaxed text-muted">{event.note}</p>
                        ) : null}
                      </div>
                    </li>
                  );
                })}
              </ol>
              {order.status === "cancelled" ? (
                <FormAlert tone="warning" className="mt-4">
                  <p>
                    {order.cancelledBy ? "Cancelled by you." : "This order was cancelled."}
                    {order.cancelReason ? ` Reason: ${order.cancelReason}` : ""}
                  </p>
                </FormAlert>
              ) : null}
            </section>
          </div>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24">
          <section className="rounded-2xl border border-line bg-paper p-5 shadow-soft sm:p-6">
            <h2 className="flex items-center gap-2 text-lg font-bold tracking-[-0.02em] text-forest">
              <ReceiptText className="size-5 text-leaf-deep" aria-hidden="true" />
              Payment
            </h2>

            <div className="mt-3 space-y-1.5 text-sm">
              <p className="flex flex-wrap items-center gap-2 font-semibold text-forest">
                {order.paymentMethod === "cod" ? (
                  <Wallet className="size-4" aria-hidden="true" />
                ) : (
                  <CreditCard className="size-4" aria-hidden="true" />
                )}
                {PAYMENT_METHOD_LABELS[order.paymentMethod]}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <OrderPaymentStatusBadge status={order.paymentStatus} />
                {payment ? <PaymentStatusBadge status={payment.status} /> : null}
              </div>
            </div>

            {payment ? (
              <>
                <dl className="mt-4 space-y-2 border-t border-line pt-3 text-sm">
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-muted">Payment number</dt>
                    <dd className="break-all text-right text-xs font-semibold text-forest">
                      {payment.paymentNumber}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-muted">Amount</dt>
                    <dd className="font-extrabold text-forest">{formatBDT(payment.amount)}</dd>
                  </div>
                  {payment.paidAt ? (
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-muted">Paid at</dt>
                      <dd className="text-right text-xs font-semibold text-forest">
                        {formatDateTime(payment.paidAt)}
                      </dd>
                    </div>
                  ) : null}
                </dl>

                {payment.method === "cod" && payment.status === "pending" ? (
                  <p className="mt-3 flex items-start gap-2 rounded-xl bg-cream/70 px-3 py-2.5 text-xs leading-relaxed text-muted">
                    <Truck className="mt-0.5 size-4 shrink-0 text-leaf-deep" aria-hidden="true" />
                    <span>
                      Pay {formatBDT(payment.amount)} in cash to the rider when your order arrives.
                      The payment record stays pending until then.
                    </span>
                  </p>
                ) : null}

                {payment.method === "sslcommerz" && payment.status === "pending" ? (
                  <div className="mt-4 space-y-2">
                    {retryError ? (
                      <FormAlert
                        tone={retryError.code === "PAYMENT_NOT_CONFIGURED" ? "warning" : "error"}
                      >
                        {retryError.message}
                      </FormAlert>
                    ) : null}
                    <Button
                      type="button"
                      className="w-full"
                      loading={retryPayment.isPending || redirecting}
                      disabled={retryPayment.isPending || redirecting}
                      onClick={() => void handleRetryPayment()}
                    >
                      {retryPayment.isPending || redirecting ? null : (
                        <ExternalLink aria-hidden="true" />
                      )}
                      Complete payment
                    </Button>
                    <p className="text-xs leading-relaxed text-muted">
                      You&apos;ll be redirected to SSLCommerz. Your order is confirmed only after
                      the server verifies the payment.
                    </p>
                  </div>
                ) : null}

                {payment.status !== "pending" ? (
                  <Button asChild variant="secondary" size="sm" className="mt-4 w-full">
                    <Link
                      href={getPaymentResultPath(
                        paymentStatusOutcome(payment),
                        payment.paymentNumber,
                      )}
                    >
                      View payment status
                      <ArrowRight aria-hidden="true" />
                    </Link>
                  </Button>
                ) : null}
              </>
            ) : (
              <p className="mt-3 text-xs leading-relaxed text-muted">
                No payment record is attached to this order.
              </p>
            )}
          </section>

          <section className="rounded-2xl border border-line bg-paper p-5 shadow-soft sm:p-6">
            <h2 className="text-base font-bold tracking-[-0.015em] text-forest">Need help?</h2>
            <p className="mt-1.5 text-xs leading-relaxed text-muted">
              Keep your order number handy when contacting the store or NityoBazar support.
            </p>
            <Button asChild variant="ghost" size="sm" className="mt-3 w-full">
              <Link href="/shop">
                <ShoppingBasket aria-hidden="true" />
                Continue shopping
              </Link>
            </Button>
          </section>
        </aside>
      </div>
    </div>
  );
}
