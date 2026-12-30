"use client";

import { ImageOff, ShoppingCart, Store } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useAddToCart } from "@/features/cart/use-cart";
import { apiErrorMessage } from "@/lib/auth-errors";
import type { ProductSummary } from "@/lib/catalogue";
import { formatBDT } from "@/lib/format";
import { getProductPath } from "@/lib/routes";
import { useAuth } from "@/providers/auth-provider";

type AiProductCardProps = {
  product: ProductSummary;
  /** Called after the product link is activated (for example to close the chat panel). */
  onNavigate?: () => void;
};

/** Compact product card used by the shopping assistant's re-resolved catalogue results. */
export function AiProductCard({ product, onNavigate }: AiProductCardProps) {
  const { user, status } = useAuth();
  const addToCart = useAddToCart();
  const image = product.images[0];
  const hasDiscount = product.discountPercent > 0 && product.discountedPrice !== null;
  const productPath = getProductPath(product.slug);
  const isCustomer = status === "authenticated" && user?.role === "customer";
  const available = product.inStock;

  async function handleAddToCart() {
    if (!user) return;

    if (user.role !== "customer") {
      toast.error("Only customer accounts can add items to a cart.");
      return;
    }

    try {
      await addToCart.mutateAsync({ productId: product.id, quantity: 1 });
      toast.success(`${product.name} added to cart`, {
        description: "Open your cart to adjust quantities before checkout.",
      });
    } catch (error) {
      toast.error(apiErrorMessage(error));
    }
  }

  return (
    <article
      data-ai-product-card={product.slug}
      className="flex gap-3 rounded-2xl border border-line bg-paper p-3 shadow-soft"
    >
      <div className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-cream-deep">
        {image ? (
          <Image
            src={image}
            alt=""
            fill
            unoptimized
            sizes="64px"
            className="object-cover"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-forest/35">
            <ImageOff className="size-6" aria-hidden="true" />
          </div>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-[0.65rem] font-bold uppercase tracking-[0.12em] text-gold-deep">
          {product.category.name}
        </p>
        <h4 className="mt-0.5 text-sm font-bold leading-snug tracking-[-0.01em] text-forest">
          <Link
            href={productPath}
            onClick={onNavigate}
            className="rounded-sm underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
          >
            {product.name}
          </Link>
        </h4>
        <p className="mt-0.5 flex items-center gap-1 text-xs font-medium text-muted">
          <Store className="size-3 shrink-0" aria-hidden="true" />
          <span className="truncate">{product.store.name}</span>
        </p>

        <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
            <span className="text-sm font-extrabold tracking-[-0.02em] text-forest">
              {formatBDT(product.effectivePrice)}
            </span>
            {hasDiscount ? (
              <del className="text-[0.7rem] font-medium text-muted">
                <span className="sr-only">Regular price </span>
                {formatBDT(product.regularPrice)}
              </del>
            ) : null}
            <span className="rounded-full bg-cream-deep/70 px-2 py-0.5 text-[0.65rem] font-semibold text-muted">
              {product.unit}
            </span>
          </div>

          <Button
            type="button"
            size="sm"
            variant="secondary"
            className="h-8 px-2.5 text-xs"
            disabled={!available}
            loading={isCustomer && addToCart.isPending}
            aria-label={`Add to cart: ${product.name}`}
            onClick={handleAddToCart}
          >
            {isCustomer && addToCart.isPending ? null : <ShoppingCart aria-hidden="true" />}
            {available ? "Add to cart" : "Out of stock"}
          </Button>
        </div>
      </div>
    </article>
  );
}
