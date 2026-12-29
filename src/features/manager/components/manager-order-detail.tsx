"use client";

import {
  ArrowLeft,
  CircleCheck,
  Clock,
  CreditCard,
  ImageOff,
  MapPin,
  Phone,
  ReceiptText,
  RefreshCw,
  Truck,
  UserRound,
  Wallet,
  XCircle,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

import { EmptyState } from "@/components/shared/empty-state";
import { FormAlert } from "@/components/shared/form-alert";
import { FormField } from "@/components/shared/form-field";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ManagerHeader } from "@/features/manager/components/manager-header";
import { NEXT_STATUS_ACTION_LABELS } from "@/features/manager/status";
import { useManagerOrder, useUpdateManagerOrderStatus } from "@/features/manager/use-manager";
import { OrderDetailSkeleton } from "@/features/orders/components/order-detail-skeleton";
import {
  OrderPaymentStatusBadge,
  OrderStatusBadge,
} from "@/features/orders/components/status-badges";
import { getOrderStatusMeta, PAYMENT_METHOD_LABELS } from "@/features/orders/status";
import { ApiError } from "@/lib/api";
import { apiErrorMessage, isApiErrorCode } from "@/lib/auth-errors";
import { formatBDT, formatDateTime } from "@/lib/format";
import { buildLoginHref, getManagerOrderPath, ROUTES } from "@/lib/routes";
import { MANAGER_ORDER_TRANSITIONS, type ManagerOrder } from "@/types/manager";
import type { OrderStatus } from "@/types/orders";

const MAX_NOTE_LENGTH = 300;

function isAuthFailure(error: unknown): boolean {
  return (
    (error instanceof ApiError && error.status === 401) ||
    isApiErrorCode(error, "UNAUTHENTICATED", "INVALID_ACCESS_TOKEN", "INVALID_REFRESH_TOKEN")
  );
}

function isOrderMissing(error: unknown): boolean {
  return (
    (error instanceof ApiError && error.status === 404) ||
    isApiErrorCode(error, "ORDER_NOT_FOUND")
  );
}

function BackToOrdersLink() {
  return (
    <Link
      href={ROUTES.managerOrders}
      className="inline-flex items-center gap-1.5 rounded-lg text-sm font-semibold text-forest underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-cream"
    >
      <ArrowLeft className="size-4" aria-hidden="true" />
      Back to orders
    </Link>
  );
}

export function ManagerOrderDetail({ orderId }: { orderId: string }) {
  const detailQuery = useManagerOrder(orderId);
  const updateStatus = useUpdateManagerOrderStatus();
  const [note, setNote] = useState("");
  const [cancelOpen, setCancelOpen] = useState(false);
  const [pendingStatus, setPendingStatus] = useState<OrderStatus | null>(null);
  const [actionError, setActionError] = useState<{ message: string; code?: string } | null>(
    null,
  );
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  if (detailQuery.isPending) {
    return (
      <div className="container-page py-10 sm:py-14">
        <BackToOrdersLink />
        <div className="mt-6">
          <OrderDetailSkeleton />
        </div>
      </div>
    );
  }

  if (detailQuery.isError) {
    const error = detailQuery.error;

    if (isAuthFailure(error)) {
      return (
        <div className="container-page py-10 sm:py-14">
          <div className="mx-auto max-w-2xl rounded-3xl border border-line bg-paper px-6 py-10 shadow-soft sm:px-10">
            <EmptyState
              icon={ReceiptText}
              eyebrow="Session expired"
              title="Please sign in to view this order."
              description="Your session has expired. Sign in again to manage this store order."
              titleAs="h1"
              actions={
                <Button asChild size="lg">
                  <Link href={buildLoginHref(getManagerOrderPath(orderId))}>Log in</Link>
                </Button>
              }
            />
          </div>
        </div>
      );
    }

    if (isOrderMissing(error)) {
      return (
        <div className="container-page py-10 sm:py-14">
          <div className="mx-auto max-w-2xl rounded-3xl border border-line bg-paper px-6 py-10 shadow-soft sm:px-10">
            <EmptyState
              icon={ReceiptText}
              eyebrow="Order not found"
              title="We couldn't find that order."
              description="The order may have been deleted, or it belongs to a different store. Check your store's order list."
              titleAs="h1"
              actions={
                <Button asChild size="lg">
                  <Link href={ROUTES.managerOrders}>Back to orders</Link>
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
            <Button type="button" variant="secondary" onClick={() => void detailQuery.refetch()}>
              <RefreshCw aria-hidden="true" />
              Try again
            </Button>
            <Button asChild variant="ghost">
              <Link href={ROUTES.managerOrders}>Back to orders</Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const order = detailQuery.data;
  const allowedNext = MANAGER_ORDER_TRANSITIONS[order.status];
  const transitionTargets = allowedNext.filter((target) => target !== "cancelled");
  const canCancel = allowedNext.includes("cancelled");
  const hasActions = transitionTargets.length > 0 || canCancel;

  async function applyTransition(target: ManagerOrder["status"]) {
    setActionError(null);
    setSuccessMessage(null);
    setPendingStatus(target);
    try {
      await updateStatus.mutateAsync({
        orderId: order.id,
        status: target,
        note: note.trim() === "" ? undefined : note.trim(),
      });
      setNote("");
      setCancelOpen(false);
      const message =
        target === "cancelled"
          ? "Order cancelled."
          : `Order marked as ${getOrderStatusMeta(target).label.toLowerCase()}.`;
      setSuccessMessage(message);
      toast.success(message);
    } catch (caught) {
      const code = caught instanceof ApiError ? caught.code : undefined;
      setActionError({ message: apiErrorMessage(caught), code });
      if (code === "INVALID_ORDER_STATUS_TRANSITION" || code === "ORDER_STATUS_CHANGED") {
        void detailQuery.refetch();
      }
    } finally {
      setPendingStatus(null);
    }
  }

  return (
    <div className="container-page py-10 sm:py-14">
      <BackToOrdersLink />

      <div className="mt-4">
        <ManagerHeader
          eyebrow="Manager workspace"
          title={order.orderNumber}
          description={`Placed ${formatDateTime(order.createdAt)} · ${PAYMENT_METHOD_LABELS[order.paymentMethod]}`}
        />
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <OrderStatusBadge status={order.status} />
        <OrderPaymentStatusBadge status={order.paymentStatus} />
        <span className="text-xs text-muted">
          Store: {order.store?.name ?? "Your assigned store"}
        </span>
      </div>

      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-6">
          <section
            aria-labelledby="manager-status-heading"
            className="rounded-2xl border border-line bg-paper p-5 shadow-soft sm:p-6"
          >
            <h2
              id="manager-status-heading"
              className="flex items-center gap-2 text-lg font-bold tracking-[-0.02em] text-forest"
            >
              <Truck className="size-5 text-leaf-deep" aria-hidden="true" />
              Update order status
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-muted">
              Orders move through the lifecycle one step at a time: pending, confirmed, processing,
              ready for delivery, out for delivery, delivered. Pending or confirmed orders can be
              cancelled.
            </p>

            {successMessage ? (
              <FormAlert tone="success" className="mt-4" role="status">
                {successMessage}
              </FormAlert>
            ) : null}
            {actionError ? (
              <FormAlert
                tone={
                  actionError.code === "INVALID_ORDER_STATUS_TRANSITION" ||
                  actionError.code === "ORDER_STATUS_CHANGED"
                    ? "warning"
                    : "error"
                }
                className="mt-4"
              >
                {actionError.message}
              </FormAlert>
            ) : null}

            {hasActions ? (
              <div className="mt-4 space-y-4">
                <FormField
                  id="manager-status-note"
                  label="Status note"
                  optional
                  hint={`${note.length}/${MAX_NOTE_LENGTH}`}
                >
                  <Textarea
                    id="manager-status-note"
                    rows={3}
                    maxLength={MAX_NOTE_LENGTH}
                    value={note}
                    onChange={(event) => setNote(event.target.value)}
                    placeholder="Optional note shown on the order timeline"
                  />
                </FormField>

                {cancelOpen ? (
                  <div
                    role="group"
                    aria-label="Confirm cancellation"
                    className="rounded-xl border border-danger/25 bg-danger-soft/50 p-4"
                  >
                    <p className="text-sm font-bold text-forest">
                      Cancel order {order.orderNumber}?
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-muted">
                      Cancelling returns this order&apos;s items to your store stock.{" "}
                      {order.paymentMethod === "sslcommerz"
                        ? order.paymentStatus === "paid"
                          ? "The online payment was received and will be marked refund pending for reconciliation."
                          : "Any pending online payment for this order is cancelled."
                        : "The order will be closed as cancelled."}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button
                        type="button"
                        variant="destructive"
                        loading={pendingStatus === "cancelled"}
                        disabled={updateStatus.isPending}
                        onClick={() => void applyTransition("cancelled")}
                      >
                        Yes, cancel order
                      </Button>
                      <Button
                        type="button"
                        variant="secondary"
                        disabled={updateStatus.isPending}
                        onClick={() => setCancelOpen(false)}
                      >
                        Keep order
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div
                    role="group"
                    aria-label="Status actions"
                    className="flex flex-wrap items-center gap-2"
                  >
                    {transitionTargets.map((target) => (
                      <Button
                        key={target}
                        type="button"
                        loading={pendingStatus === target}
                        disabled={updateStatus.isPending}
                        onClick={() => void applyTransition(target)}
                      >
                        {NEXT_STATUS_ACTION_LABELS[target]}
                      </Button>
                    ))}
                    {canCancel ? (
                      <Button
                        type="button"
                        variant="secondary"
                        className="text-danger"
                        disabled={updateStatus.isPending}
                        onClick={() => {
                          setActionError(null);
                          setSuccessMessage(null);
                          setCancelOpen(true);
                        }}
                      >
                        <XCircle aria-hidden="true" />
                        Cancel order
                      </Button>
                    ) : null}
                  </div>
                )}
              </div>
            ) : (
              <FormAlert tone="info" className="mt-4">
                This order is {getOrderStatusMeta(order.status).label.toLowerCase()}. No further
                status changes are available.
              </FormAlert>
            )}
          </section>

          <section
            aria-labelledby="manager-customer-heading"
            className="rounded-2xl border border-line bg-paper p-5 shadow-soft sm:p-6"
          >
            <h2
              id="manager-customer-heading"
              className="flex items-center gap-2 text-lg font-bold tracking-[-0.02em] text-forest"
            >
              <UserRound className="size-5 text-leaf-deep" aria-hidden="true" />
              Customer &amp; delivery
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="min-w-0 rounded-xl border border-line bg-cream/40 p-3.5">
                <p className="text-overline uppercase text-gold-deep">Customer</p>
                <p className="mt-1 break-words text-sm font-bold text-forest">
                  {order.customer.name || order.deliveryAddress.name}
                </p>
                {order.customer.email ? (
                  <p className="mt-0.5 break-all text-xs text-muted">{order.customer.email}</p>
                ) : null}
                {order.customer.phone ? (
                  <p className="mt-0.5 text-xs text-muted">{order.customer.phone}</p>
                ) : null}
              </div>
              <div className="min-w-0 rounded-xl border border-line bg-cream/40 p-3.5">
                <p className="text-overline uppercase text-gold-deep">Delivery address</p>
                <p className="mt-1 text-sm font-bold text-forest">{order.deliveryAddress.name}</p>
                <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted">
                  <Phone className="size-3.5 shrink-0" aria-hidden="true" />
                  {order.deliveryAddress.phone}
                </p>
                <p className="mt-1 flex items-start gap-1.5 text-xs leading-relaxed text-muted">
                  <MapPin className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    {order.deliveryAddress.address}
                    {order.deliveryAddress.city ? `, ${order.deliveryAddress.city}` : ""}
                  </span>
                </p>
                {order.deliveryAddress.note ? (
                  <p className="mt-1 text-xs leading-relaxed text-muted">
                    <span className="font-semibold text-forest">Delivery note:</span>{" "}
                    {order.deliveryAddress.note}
                  </p>
                ) : null}
              </div>
            </div>
          </section>

          <section
            aria-labelledby="manager-items-heading"
            className="overflow-hidden rounded-2xl border border-line bg-paper shadow-soft"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-4 sm:px-6">
              <h2
                id="manager-items-heading"
                className="text-lg font-bold tracking-[-0.02em] text-forest"
              >
                Items
              </h2>
              <span className="text-xs font-medium text-muted">
                {order.items.length} {order.items.length === 1 ? "item" : "items"}
              </span>
            </div>

            <ul className="divide-y divide-line px-5 sm:px-6">
              {order.items.map((item, index) => (
                <li key={`${item.productId}-${index}`} className="flex items-start gap-4 py-4">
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
                    <p className="break-words text-sm font-bold leading-snug text-forest">
                      {item.name}
                    </p>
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
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24">
          <section
            aria-labelledby="manager-payment-heading"
            className="rounded-2xl border border-line bg-paper p-5 shadow-soft sm:p-6"
          >
            <h2
              id="manager-payment-heading"
              className="flex items-center gap-2 text-lg font-bold tracking-[-0.02em] text-forest"
            >
              <ReceiptText className="size-5 text-leaf-deep" aria-hidden="true" />
              Payment
            </h2>

            <div className="mt-3 space-y-2 text-sm">
              <p className="flex items-center gap-2 font-semibold text-forest">
                {order.paymentMethod === "cod" ? (
                  <Wallet className="size-4" aria-hidden="true" />
                ) : (
                  <CreditCard className="size-4" aria-hidden="true" />
                )}
                {PAYMENT_METHOD_LABELS[order.paymentMethod]}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <OrderPaymentStatusBadge status={order.paymentStatus} />
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-line pt-2">
                <span className="text-muted">Order total</span>
                <span className="font-extrabold text-forest">{formatBDT(order.total)}</span>
              </div>
            </div>

            {order.paymentMethod === "cod" ? (
              order.paymentStatus === "paid" ? (
                <FormAlert tone="success" className="mt-3 text-xs">
                  Cash payment collected for this order.
                </FormAlert>
              ) : order.status === "out_for_delivery" ? (
                <FormAlert tone="info" className="mt-3 text-xs">
                  Collect {formatBDT(order.total)} in cash on delivery. Marking the order delivered
                  settles the COD payment on the server.
                </FormAlert>
              ) : order.paymentStatus === "unpaid" && order.status !== "cancelled" ? (
                <p className="mt-3 text-xs leading-relaxed text-muted">
                  Collect {formatBDT(order.total)} in cash when the order is delivered.
                </p>
              ) : null
            ) : null}

            {order.paymentMethod === "sslcommerz" ? (
              order.paymentStatus === "refund_pending" ? (
                <FormAlert tone="warning" className="mt-3 text-xs">
                  This order was paid online and cancelled. The payment is marked refund pending for
                  reconciliation by NityoBazar support.
                </FormAlert>
              ) : order.paymentStatus === "unpaid" ? (
                <FormAlert tone="warning" className="mt-3 text-xs">
                  Online payment hasn&apos;t been completed yet. Payment status is confirmed by the
                  server after SSLCommerz verification.
                </FormAlert>
              ) : order.paymentStatus === "failed" ? (
                <FormAlert tone="warning" className="mt-3 text-xs">
                  The customer&apos;s online payment attempt failed.
                </FormAlert>
              ) : null
            ) : null}
          </section>

          <section
            aria-labelledby="manager-timeline-heading"
            className="rounded-2xl border border-line bg-paper p-5 shadow-soft sm:p-6"
          >
            <h2
              id="manager-timeline-heading"
              className="flex items-center gap-2 text-lg font-bold tracking-[-0.02em] text-forest"
            >
              <Clock className="size-5 text-leaf-deep" aria-hidden="true" />
              Order timeline
            </h2>

            {order.status === "cancelled" ? (
              <FormAlert tone="warning" className="mt-3 text-xs">
                {order.cancelledBy ? "Cancelled by the store manager." : "This order was cancelled."}
                {order.cancelReason ? ` Reason: ${order.cancelReason}` : ""}
              </FormAlert>
            ) : null}

            <ol className="mt-4 space-y-4">
              {order.statusHistory.map((event, index) => {
                const meta = getOrderStatusMeta(event.status);
                const isLast = index === order.statusHistory.length - 1;
                return (
                  <li key={`${event.status}-${event.at}-${index}`} className="flex gap-3">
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
                        <p className="mt-1 break-words text-xs leading-relaxed text-muted">
                          {event.note}
                        </p>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>
        </aside>
      </div>
    </div>
  );
}
