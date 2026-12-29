"use client";

import {
  AlertTriangle,
  ArrowRight,
  ImageOff,
  Minus,
  Plus,
  RefreshCw,
  ShoppingBasket,
  Store,
  Trash2,
  Truck,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

import { EmptyState } from "@/components/shared/empty-state";
import { FormAlert } from "@/components/shared/form-alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  useCartQuery,
  useClearCart,
  useRemoveCartItem,
  useUpdateCartItem,
} from "@/features/cart/use-cart";
import { CartSkeleton } from "@/features/cart/components/cart-skeleton";
import { ApiError } from "@/lib/api";
import { apiErrorMessage, isApiErrorCode } from "@/lib/auth-errors";
import { formatBDT } from "@/lib/format";
import { buildLoginHref, getProductPath, getStorePath } from "@/lib/routes";
import type { ResolvedCart, ResolvedCartGroup, ResolvedCartItem } from "@/types/cart";
import { cn } from "@/lib/utils";

const MAX_QUANTITY = 99;

type PendingAction = { productId: string; type: "update" | "remove" } | null;

function itemName(item: ResolvedCartItem): string {
  return item.product?.name ?? "Unavailable product";
}

function storeName(group: ResolvedCartGroup): string {
  return group.store?.name ?? "Unavailable items";
}

function FreeDeliveryProgress({
  group,
  threshold,
}: {
  group: ResolvedCartGroup;
  threshold: number;
}) {
  const availableItems = group.items.filter((item) => item.available);
  if (availableItems.length === 0) return null;

  const label = storeName(group);
  if (group.summary.freeDeliveryApplied) {
    return (
      <p className="flex items-center gap-2 text-xs font-semibold text-success">
        <Truck className="size-4 shrink-0" aria-hidden="true" />
        Free delivery applied for {label}.
      </p>
    );
  }

  if (group.summary.deliveryCharge === 0) return null;

  const remaining = Math.max(0, threshold - group.summary.subtotal);
  const progress = threshold > 0 ? Math.min(100, Math.round((group.summary.subtotal / threshold) * 100)) : 0;

  return (
    <div className="space-y-2">
      <p className="flex items-center gap-2 text-xs font-medium text-muted">
        <Truck className="size-4 shrink-0 text-leaf-deep" aria-hidden="true" />
        Add <span className="font-bold text-forest">{formatBDT(remaining)}</span> more from {label} for
        free delivery.
      </p>
      <div
        role="progressbar"
        aria-label={`Progress toward free delivery from ${label}`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress}
        className="h-1.5 w-full overflow-hidden rounded-full bg-cream-deep"
      >
        <div className="h-full rounded-full bg-leaf" style={{ width: `${progress}%` }} />
      </div>
    </div>
  );
}

function CartItemRow({
  item,
  pending,
  onUpdate,
  onRemove,
}: {
  item: ResolvedCartItem;
  pending: PendingAction;
  onUpdate: (productId: string, quantity: number) => void;
  onRemove: (item: ResolvedCartItem) => void;
}) {
  const product = item.product;
  const name = itemName(item);
  const isBusy = pending?.productId === item.productId;
  const maxQuantity = product ? Math.min(MAX_QUANTITY, Math.max(1, product.stock)) : 1;
  const canReduceToStock =
    !item.available &&
    Boolean(product && product.inStock && product.stock > 0) &&
    Boolean(item.reason?.includes("left in stock"));
  const reduceQuantity = product ? Math.min(MAX_QUANTITY, product.stock) : 1;

  return (
    <li className="flex flex-col gap-4 border-t border-line py-4 first:border-t-0 first:pt-0 first:pb-0 sm:flex-row sm:items-start">
      <div className="flex min-w-0 flex-1 items-start gap-4">
        <div className="relative size-20 shrink-0 overflow-hidden rounded-xl border border-line bg-cream-deep">
          {product?.image ? (
            <Image
              src={product.image}
              alt=""
              width={80}
              height={80}
              unoptimized
              className={cn("size-full object-cover", !item.available && "opacity-55 grayscale")}
            />
          ) : (
            <div className="flex size-full items-center justify-center text-forest/35">
              <ImageOff className="size-7" aria-hidden="true" />
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-1.5">
          {product ? (
            <Link
              href={getProductPath(product.slug)}
              className="line-clamp-2 rounded-sm text-sm font-bold leading-snug text-forest underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold sm:text-base"
            >
              {name}
            </Link>
          ) : (
            <p className="text-sm font-bold text-forest sm:text-base">{name}</p>
          )}

          {product ? (
            <p className="text-xs text-muted">
              Sold as <span className="font-semibold text-forest">{product.unit}</span>
            </p>
          ) : null}

          {product && item.available ? (
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <span className="text-sm font-extrabold text-forest">
                {formatBDT(product.effectivePrice)}
              </span>
              {product.discountedPrice !== null && product.discountedPrice < product.regularPrice ? (
                <del className="text-xs font-medium text-muted">
                  <span className="sr-only">Regular price </span>
                  {formatBDT(product.regularPrice)}
                </del>
              ) : null}
            </div>
          ) : null}

          {!item.available ? (
            <p className="flex items-start gap-1.5 text-xs font-semibold text-danger">
              <AlertTriangle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
              <span>{item.reason ?? "This item is no longer available."}</span>
            </p>
          ) : null}
        </div>
      </div>

      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 sm:w-auto sm:flex-col sm:items-end sm:justify-start">
        {item.available && product ? (
          <div className="flex flex-col items-start gap-1.5 sm:items-end">
            <div className="inline-flex items-center overflow-hidden rounded-xl border border-line-strong bg-cream/60">
              <button
                type="button"
                onClick={() => onUpdate(item.productId, item.quantity - 1)}
                disabled={isBusy || item.quantity <= 1}
                aria-label={`Decrease quantity of ${name}`}
                className="inline-flex size-9 items-center justify-center text-forest transition-colors hover:bg-forest/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-gold disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Minus className="size-3.5" aria-hidden="true" />
              </button>
              <span
                aria-live="polite"
                aria-label={`Quantity of ${name}`}
                className="flex h-9 min-w-10 items-center justify-center border-x border-line-strong px-2 text-sm font-bold text-forest"
              >
                {item.quantity}
              </span>
              <button
                type="button"
                onClick={() => onUpdate(item.productId, item.quantity + 1)}
                disabled={isBusy || item.quantity >= maxQuantity}
                aria-label={`Increase quantity of ${name}`}
                className="inline-flex size-9 items-center justify-center text-forest transition-colors hover:bg-forest/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-gold disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Plus className="size-3.5" aria-hidden="true" />
              </button>
            </div>
            <div className="flex items-baseline gap-2">
              {item.lineDiscount > 0 ? (
                <del className="text-xs text-muted">{formatBDT(item.lineSubtotal)}</del>
              ) : null}
              <span className="text-sm font-extrabold text-forest">{formatBDT(item.lineTotal)}</span>
            </div>
            {product.stock <= 5 ? (
              <span className="text-[0.6875rem] font-semibold text-warning">
                Only {product.stock} left in stock
              </span>
            ) : null}
          </div>
        ) : (
          <span className="text-xs font-medium text-muted">Not included in total</span>
        )}

        <div className="flex flex-wrap items-center gap-2">
          {canReduceToStock ? (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={isBusy}
              onClick={() => onUpdate(item.productId, reduceQuantity)}
            >
              Reduce to {reduceQuantity}
            </Button>
          ) : null}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-danger hover:bg-danger-soft"
            loading={pending?.productId === item.productId && pending.type === "remove"}
            disabled={isBusy}
            aria-label={`Remove ${name} from cart`}
            onClick={() => onRemove(item)}
          >
            {pending?.productId === item.productId && pending.type === "remove" ? null : (
              <Trash2 aria-hidden="true" />
            )}
            Remove
          </Button>
        </div>
      </div>
    </li>
  );
}

function CartGroupCard({
  group,
  threshold,
  pending,
  onUpdate,
  onRemove,
}: {
  group: ResolvedCartGroup;
  threshold: number;
  pending: PendingAction;
  onUpdate: (productId: string, quantity: number) => void;
  onRemove: (item: ResolvedCartItem) => void;
}) {
  const store = group.store;
  const label = storeName(group);

  return (
    <section
      aria-label={`Cart items from ${label}`}
      className="overflow-hidden rounded-2xl border border-line bg-paper shadow-soft"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-5 py-4 sm:px-6">
        <div className="flex min-w-0 items-start gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-line bg-cream text-leaf-deep">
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
          </div>
          <div className="min-w-0">
            {store ? (
              <Link
                href={getStorePath(store.slug)}
                className="rounded-sm text-base font-bold text-forest underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
              >
                {store.name}
              </Link>
            ) : (
              <p className="text-base font-bold text-forest">{label}</p>
            )}
            {store?.address ? (
              <p className="mt-0.5 text-xs leading-relaxed text-muted">{store.address}</p>
            ) : null}
          </div>
        </div>
        <Badge variant={group.items.some((item) => item.available) ? "leaf" : "danger"}>
          {group.items.filter((item) => item.available).reduce((sum, item) => sum + item.quantity, 0)} available
        </Badge>
      </div>

      <ul className="space-y-0 px-5 py-4 sm:px-6">
        {group.items.map((item) => (
          <CartItemRow
            key={item.productId}
            item={item}
            pending={pending}
            onUpdate={onUpdate}
            onRemove={onRemove}
          />
        ))}
      </ul>

      <div className="space-y-4 border-t border-line bg-cream/50 px-5 py-4 sm:px-6">
        <FreeDeliveryProgress group={group} threshold={threshold} />

        <dl className="space-y-1.5 text-sm">
          <div className="flex items-center justify-between gap-3">
            <dt className="text-muted">Items subtotal</dt>
            <dd className="font-semibold text-forest">{formatBDT(group.summary.subtotal)}</dd>
          </div>
          {group.summary.discountTotal > 0 ? (
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted">Discounts</dt>
              <dd className="font-semibold text-success">-{formatBDT(group.summary.discountTotal)}</dd>
            </div>
          ) : null}
          <div className="flex items-center justify-between gap-3">
            <dt className="text-muted">Delivery</dt>
            <dd className="font-semibold text-forest">
              {group.summary.freeDeliveryApplied ? "Free" : formatBDT(group.summary.deliveryCharge)}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-3 border-t border-line pt-2 text-base">
            <dt className="font-bold text-forest">Store total</dt>
            <dd className="font-extrabold text-forest">{formatBDT(group.summary.total)}</dd>
          </div>
        </dl>
      </div>
    </section>
  );
}

function CartShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="container-page py-10 sm:py-14">
      <header className="max-w-2xl">
        <p className="text-overline uppercase text-gold-deep">Your basket</p>
        <h1 className="mt-2 text-title text-forest">My cart</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted sm:text-base">
          Review quantities and live prices. Totals are always calculated by the server.
        </p>
      </header>
      <div className="mt-8">{children}</div>
    </div>
  );
}

export function CartView() {
  const { data: cart, isPending, isError, error, refetch } = useCartQuery();
  const updateItem = useUpdateCartItem();
  const removeItem = useRemoveCartItem();
  const clearCart = useClearCart();
  const [pending, setPending] = useState<PendingAction>(null);
  const [lineError, setLineError] = useState<string | null>(null);
  const [clearConfirm, setClearConfirm] = useState(false);

  async function handleUpdate(productId: string, quantity: number) {
    if (quantity < 1) return;
    setLineError(null);
    setPending({ productId, type: "update" });
    try {
      await updateItem.mutateAsync({ productId, quantity });
    } catch (caught) {
      const message = apiErrorMessage(caught);
      setLineError(message);
      toast.error(message);
    } finally {
      setPending(null);
    }
  }

  async function handleRemove(item: ResolvedCartItem) {
    setLineError(null);
    setPending({ productId: item.productId, type: "remove" });
    try {
      await removeItem.mutateAsync(item.productId);
      toast.success(`${itemName(item)} removed from cart`);
    } catch (caught) {
      const message = apiErrorMessage(caught);
      setLineError(message);
      toast.error(message);
    } finally {
      setPending(null);
    }
  }

  async function handleClear() {
    setLineError(null);
    try {
      await clearCart.mutateAsync();
      setClearConfirm(false);
      toast.success("Cart cleared.");
    } catch (caught) {
      const message = apiErrorMessage(caught);
      setLineError(message);
      toast.error(message);
    }
  }

  if (isPending) return <CartSkeleton />;

  if (isError) {
    const isAuthError =
      (error instanceof ApiError && error.status === 401) ||
      isApiErrorCode(error, "UNAUTHENTICATED", "INVALID_ACCESS_TOKEN");

    if (isAuthError) {
      return (
        <CartShell>
          <EmptyState
            icon={ShoppingBasket}
            title="Please sign in to view your cart."
            description="Your session has expired. Sign in again to see the items saved in your cart."
            titleAs="h2"
            actions={
              <Button asChild>
                <Link href={buildLoginHref("/cart")}>Log in</Link>
              </Button>
            }
          />
        </CartShell>
      );
    }

    return (
      <CartShell>
        <div className="mx-auto max-w-xl rounded-3xl border border-line bg-paper px-6 py-10 text-center shadow-soft">
          <h2 className="text-heading text-forest">We couldn&apos;t load your cart.</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            {apiErrorMessage(error, "The cart service is temporarily unavailable.")}
          </p>
          <Button type="button" variant="secondary" className="mt-5" onClick={() => void refetch()}>
            <RefreshCw aria-hidden="true" />
            Try again
          </Button>
        </div>
      </CartShell>
    );
  }

  const resolved = cart as ResolvedCart;

  if (resolved.items.length === 0) {
    return (
      <CartShell>
        <EmptyState
          icon={ShoppingBasket}
          eyebrow="Your cart is empty"
          title="Your basket is waiting for its first item."
          description="Browse fresh produce and everyday essentials from trusted local stores."
          className="rounded-3xl border border-line bg-paper px-6 py-12 shadow-soft"
          actions={
            <Button asChild size="lg">
              <Link href="/shop">
                Start shopping
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          }
        />
      </CartShell>
    );
  }

  const summary = resolved.summary;
  const hasAvailableItems = resolved.groups.some((group) =>
    group.items.some((item) => item.available),
  );
  const checkoutBlocked = !hasAvailableItems || summary.unavailableCount > 0;

  return (
    <CartShell>
      {lineError ? (
        <FormAlert tone="error" className="mb-5">
          {lineError}
        </FormAlert>
      ) : null}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-6">
          {resolved.groups.map((group) => (
            <CartGroupCard
              key={group.store?.id ?? "__unavailable__"}
              group={group}
              threshold={summary.freeDeliveryThreshold}
              pending={pending}
              onUpdate={handleUpdate}
              onRemove={handleRemove}
            />
          ))}
        </div>

        <aside
          aria-label="Order summary"
          className="space-y-4 rounded-2xl border border-line bg-paper p-5 shadow-soft sm:p-6 lg:sticky lg:top-24"
        >
          <h2 className="text-lg font-bold tracking-[-0.02em] text-forest">Order summary</h2>

          <dl className="space-y-2 text-sm">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted">Items</dt>
              <dd className="font-semibold text-forest">{summary.itemCount}</dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted">Subtotal</dt>
              <dd className="font-semibold text-forest">{formatBDT(summary.subtotal)}</dd>
            </div>
            {summary.discountTotal > 0 ? (
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">Discounts</dt>
                <dd className="font-semibold text-success">-{formatBDT(summary.discountTotal)}</dd>
              </div>
            ) : null}
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted">Delivery</dt>
              <dd className="font-semibold text-forest">
                {summary.deliveryCharge === 0 ? "Free" : formatBDT(summary.deliveryCharge)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3 border-t border-line pt-2.5 text-base">
              <dt className="font-bold text-forest">Total</dt>
              <dd className="font-extrabold text-forest">{formatBDT(summary.total)}</dd>
            </div>
          </dl>

          {summary.unavailableCount > 0 ? (
            <FormAlert tone="warning">
              {summary.unavailableCount}{" "}
              {summary.unavailableCount === 1 ? "item is" : "items are"} unavailable. Remove or adjust{" "}
              {summary.unavailableCount === 1 ? "it" : "them"} to continue to checkout.
            </FormAlert>
          ) : null}

          {checkoutBlocked ? (
            <>
              <Button type="button" size="lg" className="h-12 w-full" disabled aria-describedby="cart-checkout-hint">
                Proceed to checkout
              </Button>
              <p id="cart-checkout-hint" className="text-xs leading-relaxed text-muted">
                {!hasAvailableItems
                  ? "Add an available item to your cart to check out."
                  : "Checkout becomes available once every item in your cart is available."}
              </p>
            </>
          ) : (
            <Button asChild size="lg" className="h-12 w-full">
              <Link href="/checkout">
                Proceed to checkout
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          )}

          <p className="text-xs leading-relaxed text-muted">
            Totals are calculated by the server and re-checked when you place the order.
          </p>

          <div className="border-t border-line pt-4">
            {clearConfirm ? (
              <div className="space-y-2.5 rounded-xl border border-danger/20 bg-danger-soft/60 p-3.5">
                <p className="text-sm font-semibold text-forest">Remove all items from your cart?</p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    loading={clearCart.isPending}
                    onClick={handleClear}
                  >
                    Yes, clear cart
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={clearCart.isPending}
                    onClick={() => setClearConfirm(false)}
                  >
                    Keep items
                  </Button>
                </div>
              </div>
            ) : (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="w-full text-danger hover:bg-danger-soft"
                onClick={() => setClearConfirm(true)}
              >
                <Trash2 aria-hidden="true" />
                Clear cart
              </Button>
            )}
          </div>
        </aside>
      </div>
    </CartShell>
  );
}
