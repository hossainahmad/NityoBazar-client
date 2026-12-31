"use client";

import { Info, Minus, Plus, ShoppingCart } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

import { FormAlert } from "@/components/shared/form-alert";
import { Button } from "@/components/ui/button";
import { useAddToCart } from "@/features/cart/use-cart";
import { apiErrorMessage, isApiErrorCode } from "@/lib/auth-errors";
import { buildLoginHref } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { useAuth } from "@/providers/auth-provider";

const MAX_QUANTITY = 99;

type PurchasePanelProps = {
  productId: string;
  name: string;
  unit: string;
  stock: number;
  inStock: boolean;
  /** Current product path used to preserve the intended route through login. */
  returnTo: string;
  className?: string;
};

/**
 * Product page purchase controls. Quantity is clamped to available stock (and
 * the server's 99-unit cart limit); "Add to cart" writes to the persistent
 * server cart for customer accounts.
 */
export function PurchasePanel({
  productId,
  name,
  unit,
  stock,
  inStock,
  returnTo,
  className,
}: PurchasePanelProps) {
  const { user, status } = useAuth();
  const addToCart = useAddToCart();
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState<string | null>(null);

  const maxQuantity = inStock ? Math.min(MAX_QUANTITY, Math.max(1, Math.floor(stock))) : 1;
  const current = Math.min(Math.max(1, quantity), maxQuantity);
  const controlsDisabled = !inStock;
  const isCustomer = status === "authenticated" && user?.role === "customer";
  const isNonCustomer = status === "authenticated" && Boolean(user) && user?.role !== "customer";

  const note = !inStock
    ? "This item is out of stock right now. Check back soon."
    : status === "loading"
      ? "Checking your account…"
      : !user
        ? "Sign in with a customer account to add this item to your cart."
        : isNonCustomer
          ? "Only customer accounts can add items to a cart."
          : "Items are saved to your cart. Final totals are confirmed at checkout.";

  const decrease = () => setQuantity((value) => Math.max(1, Math.min(value, maxQuantity) - 1));
  const increase = () =>
    setQuantity((value) => Math.min(maxQuantity, Math.max(1, value) + 1));

  async function handleAddToCart() {
    setError(null);

    if (!user) return;
    if (user.role !== "customer") {
      const message = "Only customer accounts can add items to a cart.";
      setError(message);
      toast.error(message);
      return;
    }

    try {
      await addToCart.mutateAsync({ productId, quantity: current });
      toast.success(`Added ${current} × ${name} to your cart`, {
        description: "Open your cart to review items and checkout.",
      });
    } catch (caught) {
      const message = apiErrorMessage(caught);
      setError(message);
      toast.error(message);
      if (isApiErrorCode(caught, "UNAUTHENTICATED", "INVALID_ACCESS_TOKEN")) {
        window.location.assign(buildLoginHref(returnTo));
      }
    }
  }

  const addButton = !inStock ? (
    <Button
      type="button"
      size="lg"
      className="mt-5 h-12 w-full"
      disabled
      aria-describedby="purchase-note"
    >
      <ShoppingCart aria-hidden="true" />
      Out of stock
    </Button>
  ) : status === "loading" ? (
    <Button
      type="button"
      size="lg"
      className="mt-5 h-12 w-full"
      loading
      disabled
      aria-describedby="purchase-note"
    >
      Add to cart
    </Button>
  ) : !user ? (
    <Button asChild size="lg" className="mt-5 h-12 w-full">
      <Link href={buildLoginHref(returnTo)} aria-describedby="purchase-note">
        <ShoppingCart aria-hidden="true" />
        Add to cart
      </Link>
    </Button>
  ) : (
    <Button
      type="button"
      size="lg"
      className="mt-5 h-12 w-full"
      loading={isCustomer && addToCart.isPending}
      aria-describedby="purchase-note"
      onClick={handleAddToCart}
    >
      {isCustomer && addToCart.isPending ? null : <ShoppingCart aria-hidden="true" />}
      Add to cart
    </Button>
  );

  return (
    <div
      className={cn(
        "rounded-md border border-forest/20 border-t-2 border-t-forest bg-paper p-5 sm:p-6",
        className,
      )}
    >
      <div className="flex flex-wrap items-end gap-x-5 gap-y-3">
        <div>
          <label
            htmlFor="purchase-quantity"
            className="block text-[0.6875rem] font-bold uppercase tracking-[0.14em] text-muted"
          >
            Quantity
          </label>
          <div className="mt-2 inline-flex items-center overflow-hidden rounded-sm border border-forest/30 bg-cream/50">
            <button
              type="button"
              onClick={decrease}
              disabled={controlsDisabled || current <= 1}
              aria-label="Decrease quantity"
              className="inline-flex size-10 items-center justify-center text-forest transition-colors hover:bg-forest hover:text-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-gold disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-forest"
            >
              <Minus className="size-4" aria-hidden="true" />
            </button>
            <input
              id="purchase-quantity"
              type="number"
              inputMode="numeric"
              readOnly
              value={current}
              aria-describedby="purchase-note"
              className="h-10 w-14 border-x border-forest/30 bg-paper text-center text-base font-bold text-forest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-gold [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
            />
            <button
              type="button"
              onClick={increase}
              disabled={controlsDisabled || current >= maxQuantity}
              aria-label="Increase quantity"
              className="inline-flex size-10 items-center justify-center text-forest transition-colors hover:bg-forest hover:text-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-gold disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-forest"
            >
              <Plus className="size-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <p className="text-xs leading-relaxed text-muted sm:mb-1.5">
          <span className="font-semibold text-forest">Sold as:</span> {unit}
          {inStock ? (
            <>
              {" "}
              · <span className="font-semibold text-forest">{name}</span>
            </>
          ) : null}
        </p>
      </div>

      {addButton}

      {error ? (
        <FormAlert tone="error" className="mt-3">
          {error}
        </FormAlert>
      ) : null}

      <p id="purchase-note" className="mt-3 flex items-start gap-2 text-sm leading-relaxed text-muted">
        <Info className="mt-0.5 size-4 shrink-0 text-gold-deep" aria-hidden="true" />
        <span>{note}</span>
      </p>
    </div>
  );
}
