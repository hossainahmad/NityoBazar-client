"use client";

import { ImageOff, ShoppingCart, Store } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAddToCart } from "@/features/cart/use-cart";
import { apiErrorMessage } from "@/lib/auth-errors";
import type { ProductSummary } from "@/lib/catalogue";
import { formatBDT } from "@/lib/format";
import { buildLoginHref, getProductPath } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { useAuth } from "@/providers/auth-provider";

type ProductCardProps = {
  product: ProductSummary;
  className?: string;
};

function stockLabel(product: ProductSummary): string {
  if (!product.inStock) return "Out of stock";
  if (product.lowStock) return `Only ${product.stock} left`;
  return "In stock";
}

/**
 * Catalogue product card used on the homepage, shop listing, store profile and
 * related products. The whole card is clickable via a stretched title link;
 * the "Add to cart" call-to-action sits above it and adds the product through
 * the server cart (guests are sent to login with this product preserved).
 */
export function ProductCard({ product, className }: ProductCardProps) {
  const { user, status } = useAuth();
  const addToCart = useAddToCart();
  const image = product.images[0];
  const hasDiscount = product.discountPercent > 0 && product.discountedPrice !== null;
  const productPath = getProductPath(product.slug);
  const available = product.inStock;
  const isCustomer = status === "authenticated" && user?.role === "customer";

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
      data-product-card={product.slug}
      className={cn(
        "group relative flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-paper shadow-soft",
        "transition-all duration-200 hover:-translate-y-0.5 hover:border-forest/20 hover:shadow-lift",
        className,
      )}
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-cream-deep">
        {image ? (
          <Image
            src={image}
            alt=""
            fill
            unoptimized
            sizes="(min-width: 1024px) 25vw, (min-width: 640px) 45vw, 50vw"
            className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-forest/30">
            <ImageOff className="size-10" aria-hidden="true" />
          </div>
        )}

        <div className="absolute inset-x-3 top-3 flex flex-wrap items-start gap-1.5">
          {hasDiscount ? (
            <Badge variant="gold" className="border-gold/60 bg-gold text-forest-deep shadow-soft">
              -{product.discountPercent}%
            </Badge>
          ) : null}
          {!available ? (
            <Badge variant="danger" className="bg-paper shadow-soft">
              Out of stock
            </Badge>
          ) : null}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <p className="text-xs font-bold tracking-[-0.01em] text-leaf-deep">
          {product.category.name}
        </p>

        <h3 className="mt-1.5 font-display text-[1.1rem] font-bold leading-snug tracking-[-0.01em] text-forest">
          <Link
            href={productPath}
            className="rounded-xl after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-gold"
          >
            {product.name}
          </Link>
        </h3>

        <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-muted">
          <Store className="size-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">{product.store.name}</span>
        </p>

        <div className="mt-3 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <span className="text-xl font-extrabold tracking-[-0.02em] text-forest">
            {formatBDT(product.effectivePrice)}
          </span>
          {hasDiscount ? (
            <del className="text-xs font-medium text-muted">
              <span className="sr-only">Regular price </span>
              {formatBDT(product.regularPrice)}
            </del>
          ) : null}
        </div>

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5 text-xs">
          <span className="rounded-lg bg-cream px-2 py-1 font-semibold text-muted">
            {product.unit}
          </span>
          <span
            className={cn(
              "inline-flex items-center gap-1.5 font-semibold",
              !available ? "text-danger" : product.lowStock ? "text-warning" : "text-success",
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                "size-1.5 rounded-full",
                !available ? "bg-danger" : product.lowStock ? "bg-warning" : "bg-success",
              )}
            />
            {stockLabel(product)}
          </span>
        </div>

        <div className="mt-auto pt-3">
          {!available ? (
            <Button variant="secondary" size="sm" className="relative z-10 h-10 w-full" disabled>
              <ShoppingCart aria-hidden="true" />
              Out of stock
            </Button>
          ) : status === "loading" ? (
            <Button
              size="sm"
              className="relative z-10 h-10 w-full"
              disabled
              aria-label={`Add to cart: ${product.name}`}
            >
              <ShoppingCart aria-hidden="true" />
              Add to cart
            </Button>
          ) : !user ? (
            <Button asChild size="sm" className="relative z-10 h-10 w-full">
              <Link href={buildLoginHref(productPath)} aria-label={`Add to cart: ${product.name}`}>
                <ShoppingCart aria-hidden="true" />
                Add to cart
              </Link>
            </Button>
          ) : (
            <Button
              size="sm"
              className="relative z-10 h-10 w-full"
              loading={isCustomer && addToCart.isPending}
              aria-label={`Add to cart: ${product.name}`}
              onClick={handleAddToCart}
            >
              {isCustomer && addToCart.isPending ? null : <ShoppingCart aria-hidden="true" />}
              Add to cart
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}
