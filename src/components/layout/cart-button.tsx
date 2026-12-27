"use client";

import { ShoppingCart } from "lucide-react";
import Link from "next/link";

import { useCartCount } from "@/features/cart/use-cart-count";
import { cn } from "@/lib/utils";

type CartButtonProps = {
  className?: string;
  onNavigate?: () => void;
};

/**
 * Cart trigger with a live item-count badge. The count comes from
 * `useCartCount`, which is wired to the server cart in Phase 5; the aria-label
 * carries the same information for assistive technology.
 */
export function CartButton({ className, onNavigate }: CartButtonProps) {
  const count = useCartCount();
  const itemLabel = count === 1 ? "1 item" : `${count} items`;

  return (
    <Link
      href="/cart"
      onClick={onNavigate}
      aria-label={`Shopping cart, ${itemLabel}`}
      className={cn(
        "relative inline-flex size-11 shrink-0 items-center justify-center rounded-xl text-forest transition-colors hover:bg-forest/6",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-cream",
        className,
      )}
    >
      <ShoppingCart className="size-5" strokeWidth={1.9} aria-hidden="true" />
      <span
        data-testid="cart-count"
        aria-hidden="true"
        className={cn(
          "absolute -right-0.5 -top-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-cream px-1 text-[0.6875rem] font-bold leading-none",
          count > 0 ? "bg-gold text-forest-deep" : "bg-forest-soft text-forest",
        )}
      >
        {count > 99 ? "99+" : count}
      </span>
    </Link>
  );
}
