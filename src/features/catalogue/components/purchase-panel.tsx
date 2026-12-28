"use client";

import { Info, Minus, Plus, ShoppingCart } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type PurchasePanelProps = {
  name: string;
  unit: string;
  stock: number;
  inStock: boolean;
  className?: string;
};

/**
 * Product page purchase controls. Quantity selection is real and clamped to
 * available stock, while "Add to cart" stays disabled with a visible note until
 * the cart and checkout phase ships.
 */
export function PurchasePanel({ name, unit, stock, inStock, className }: PurchasePanelProps) {
  const [quantity, setQuantity] = useState(1);
  const maxQuantity = Math.max(1, inStock ? Math.floor(stock) : 1);
  const current = Math.min(Math.max(1, quantity), maxQuantity);
  const controlsDisabled = !inStock;
  const note = inStock
    ? "Cart and checkout aren't live yet — ordering opens in the next release."
    : "This item is out of stock. Cart and checkout will open in an upcoming release.";

  const decrease = () => setQuantity((value) => Math.max(1, Math.min(value, maxQuantity) - 1));
  const increase = () => setQuantity((value) => Math.min(maxQuantity, Math.max(1, value) + 1));

  return (
    <div
      className={cn(
        "rounded-2xl border border-line bg-paper p-5 shadow-soft sm:p-6",
        className,
      )}
    >
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <div>
          <label
            htmlFor="purchase-quantity"
            className="block text-xs font-semibold uppercase tracking-[0.12em] text-muted"
          >
            Quantity
          </label>
          <div className="mt-2 inline-flex items-center overflow-hidden rounded-xl border border-line-strong bg-cream/60">
            <button
              type="button"
              onClick={decrease}
              disabled={controlsDisabled || current <= 1}
              aria-label="Decrease quantity"
              className="inline-flex size-11 items-center justify-center text-forest transition-colors hover:bg-forest/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-gold disabled:cursor-not-allowed disabled:opacity-40"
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
              className="h-11 w-14 border-x border-line-strong bg-transparent text-center text-base font-bold text-forest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-gold [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
            />
            <button
              type="button"
              onClick={increase}
              disabled={controlsDisabled || current >= maxQuantity}
              aria-label="Increase quantity"
              className="inline-flex size-11 items-center justify-center text-forest transition-colors hover:bg-forest/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-gold disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Plus className="size-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <p className="text-xs leading-relaxed text-muted sm:mt-6">
          <span className="font-semibold text-forest">Sold as:</span> {unit}
          {inStock ? (
            <>
              {" "}
              · <span className="font-semibold text-forest">{name}</span>
            </>
          ) : null}
        </p>
      </div>

      <Button
        type="button"
        size="lg"
        className="mt-5 h-12 w-full"
        disabled
        aria-describedby="purchase-note"
      >
        <ShoppingCart aria-hidden="true" />
        Add to cart
      </Button>

      <p id="purchase-note" className="mt-3 flex items-start gap-2 text-sm leading-relaxed text-muted">
        <Info className="mt-0.5 size-4 shrink-0 text-gold-deep" aria-hidden="true" />
        <span>{note}</span>
      </p>
    </div>
  );
}
