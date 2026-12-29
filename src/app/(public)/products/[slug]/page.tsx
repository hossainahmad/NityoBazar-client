import type { Metadata } from "next";
import {
  AlertTriangle,
  ArrowRight,
  ChevronRight,
  CircleCheck,
  CircleX,
  Clock,
  MapPin,
  Phone,
  Store,
} from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";

import { SectionHeading } from "@/components/shared/section-heading";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DataError } from "@/features/catalogue/components/data-error";
import { ProductGallery } from "@/features/catalogue/components/product-gallery";
import { ProductGrid } from "@/features/catalogue/components/product-grid";
import { PurchasePanel } from "@/features/catalogue/components/purchase-panel";
import { ProductDetailSkeleton } from "@/features/catalogue/components/skeletons";
import { ApiError } from "@/lib/api";
import { fetchProduct, getServerSession, type ProductDetail } from "@/lib/catalogue";
import { formatBDT } from "@/lib/format";
import { buildLoginHref, getProductPath, getStorePath } from "@/lib/routes";
import { buildShopHref } from "@/lib/shop-params";

type ProductPageProps = PageProps<"/products/[slug]">;

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;

  try {
    const { product } = await fetchProduct(slug);
    const image = product.images[0];
    return {
      title: product.name,
      description: product.description,
      alternates: { canonical: getProductPath(product.slug) },
      // Product details are only available to signed-in customers.
      robots: { index: false, follow: true },
      openGraph: {
        type: "website",
        title: `${product.name} | NityoBazar`,
        description: product.description,
        ...(image ? { images: [{ url: image, alt: product.name }] } : {}),
      },
    };
  } catch {
    return {
      title: "Product details",
      description: "View product details, prices and availability on NityoBazar.",
      robots: { index: false, follow: false },
    };
  }
}

/**
 * Auth-gated product detail page. The proxy performs the optimistic cookie
 * check before this renders; the content component validates the real session
 * with the API and redirects to login with the intended route.
 */
export default function ProductPage({ params }: ProductPageProps) {
  return (
    <Suspense fallback={<ProductDetailSkeleton />}>
      <ProductContent params={params} />
    </Suspense>
  );
}

function ProductLoadError() {
  return (
    <div className="container-page py-16 sm:py-20">
      <DataError
        titleAs="h1"
        title="We couldn't load this product."
        description="The product details are temporarily unavailable. Check your connection and try again in a moment."
        className="mx-auto max-w-2xl"
      />
    </div>
  );
}

async function ProductContent({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  let session;
  try {
    session = await getServerSession();
  } catch {
    return <ProductLoadError />;
  }

  if (!session) {
    redirect(buildLoginHref(getProductPath(slug)));
  }

  let result;
  try {
    result = await fetchProduct(slug);
  } catch (error) {
    if (error instanceof ApiError && (error.status === 404 || error.status === 422)) {
      notFound();
    }
    return <ProductLoadError />;
  }

  const { product, related } = result;

  return (
    <div className="pb-20 pt-8 sm:pb-24 sm:pt-10">
      <div className="container-page">
        <Breadcrumb product={product} />

        <div className="mt-8 grid items-start gap-10 lg:grid-cols-2 lg:gap-14">
          <ProductGallery images={product.images} name={product.name} />

          <div className="min-w-0">
            <Link
              href={buildShopHref({ category: product.category.slug })}
              className="inline-flex items-center gap-1.5 rounded-full border border-forest/10 bg-forest-soft px-3 py-1.5 text-xs font-semibold text-forest transition-colors hover:border-forest/25 hover:bg-leaf-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-cream"
            >
              <Store className="size-3.5" aria-hidden="true" />
              {product.category.name}
            </Link>

            <h1 className="mt-4 text-title text-forest">{product.name}</h1>

            <p className="mt-3 flex flex-wrap items-center gap-1.5 text-sm text-muted">
              <span>Sold by</span>
              <Link
                href={getStorePath(product.store.slug)}
                className="rounded-sm font-semibold text-forest underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
              >
                {product.store.name}
              </Link>
            </p>

            <PriceBlock product={product} />
            <Availability product={product} />

            <p className="mt-6 text-base leading-relaxed text-muted">{product.description}</p>

            <PurchasePanel
              productId={product.id}
              name={product.name}
              unit={product.unit}
              stock={product.stock}
              inStock={product.inStock}
              returnTo={getProductPath(product.slug)}
              className="mt-8"
            />
          </div>
        </div>

        <StoreAndDetails product={product} />

        {related.length > 0 ? (
          <section aria-labelledby="related-heading" className="mt-16 border-t border-line pt-12">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
              <SectionHeading
                eyebrow="More from this aisle"
                id="related-heading"
                title="You might also like"
                description={`Other products in ${product.category.name} from local stores.`}
              />
              <Button asChild variant="secondary" className="w-fit shrink-0">
                <Link href={buildShopHref({ category: product.category.slug })}>
                  More in {product.category.name}
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
            </div>
            <ProductGrid products={related} className="mt-8" />
          </section>
        ) : null}
      </div>
    </div>
  );
}

function Breadcrumb({ product }: { product: ProductDetail }) {
  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
        <li>
          <Link
            href="/"
            className="rounded-sm font-medium transition-colors hover:text-forest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
          >
            Home
          </Link>
        </li>
        <li aria-hidden="true">
          <ChevronRight className="size-3.5 text-muted/60" />
        </li>
        <li>
          <Link
            href="/shop"
            className="rounded-sm font-medium transition-colors hover:text-forest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
          >
            Shop
          </Link>
        </li>
        <li aria-hidden="true">
          <ChevronRight className="size-3.5 text-muted/60" />
        </li>
        <li>
          <Link
            href={buildShopHref({ category: product.category.slug })}
            className="rounded-sm font-medium transition-colors hover:text-forest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
          >
            {product.category.name}
          </Link>
        </li>
        <li aria-hidden="true">
          <ChevronRight className="size-3.5 text-muted/60" />
        </li>
        <li aria-current="page" className="line-clamp-1 max-w-[16rem] font-semibold text-forest sm:max-w-xs">
          {product.name}
        </li>
      </ol>
    </nav>
  );
}

function PriceBlock({ product }: { product: ProductDetail }) {
  const hasDiscount = product.discountPercent > 0 && product.discountedPrice !== null;

  return (
    <div className="mt-6">
      <div className="flex flex-wrap items-end gap-x-3 gap-y-2">
        <span className="text-3xl font-extrabold tracking-[-0.03em] text-forest sm:text-4xl">
          {formatBDT(product.effectivePrice)}
        </span>
        {hasDiscount ? (
          <del className="pb-1 text-base font-medium text-muted">
            <span className="sr-only">Regular price </span>
            {formatBDT(product.regularPrice)}
          </del>
        ) : null}
        {hasDiscount ? (
          <Badge variant="gold" className="mb-1.5">
            Save {product.discountPercent}%
          </Badge>
        ) : null}
      </div>
      <p className="mt-1.5 text-sm text-muted">
        Sold as <span className="font-semibold text-forest">{product.unit}</span>
      </p>
    </div>
  );
}

function Availability({ product }: { product: ProductDetail }) {
  if (!product.inStock) {
    return (
      <div className="mt-5 flex flex-wrap items-center gap-2.5">
        <Badge variant="danger">
          <CircleX aria-hidden="true" />
          Out of stock
        </Badge>
        <span className="text-sm font-medium text-muted">This item is currently unavailable.</span>
      </div>
    );
  }

  if (product.lowStock) {
    return (
      <div className="mt-5 flex flex-wrap items-center gap-2.5">
        <Badge variant="warning">
          <AlertTriangle aria-hidden="true" />
          Low stock
        </Badge>
        <span className="text-sm font-medium text-warning">
          Only {product.stock} left in stock
        </span>
      </div>
    );
  }

  return (
    <div className="mt-5 flex flex-wrap items-center gap-2.5">
      <Badge variant="success">
        <CircleCheck aria-hidden="true" />
        In stock
      </Badge>
      <span className="text-sm font-medium text-muted">{product.stock} in stock</span>
    </div>
  );
}

function StoreAndDetails({ product }: { product: ProductDetail }) {
  const { store } = product;
  const telHref = `tel:${store.phone.replace(/[\s-]+/g, "")}`;
  const availabilityText = !product.inStock
    ? "Out of stock"
    : product.lowStock
      ? `Only ${product.stock} left in stock`
      : `${product.stock} in stock`;

  return (
    <section
      aria-labelledby="product-store-heading"
      className="mt-14 overflow-hidden rounded-3xl border border-line bg-paper shadow-soft"
    >
      <div className="p-6 sm:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-overline uppercase text-gold-deep">Sold by</p>
            <h2 id="product-store-heading" className="mt-2 text-heading text-forest">
              {store.name}
            </h2>
            {store.description ? (
              <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">
                {store.description}
              </p>
            ) : null}

            <ul className="mt-5 grid gap-2.5 text-sm text-muted sm:grid-cols-2">
              <li className="flex items-start gap-2">
                <MapPin className="mt-0.5 size-4 shrink-0 text-leaf-deep" aria-hidden="true" />
                <span>{store.address}</span>
              </li>
              <li className="flex items-start gap-2">
                <Phone className="mt-0.5 size-4 shrink-0 text-leaf-deep" aria-hidden="true" />
                <a
                  href={telHref}
                  className="rounded-sm font-semibold text-forest underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
                >
                  {store.phone}
                </a>
              </li>
              {store.openingHours ? (
                <li className="flex items-start gap-2 sm:col-span-2">
                  <Clock className="mt-0.5 size-4 shrink-0 text-leaf-deep" aria-hidden="true" />
                  <span>{store.openingHours}</span>
                </li>
              ) : null}
            </ul>
          </div>

          <Button asChild variant="secondary" className="group w-fit shrink-0">
            <Link href={getStorePath(store.slug)}>
              Visit store
              <ArrowRight
                className="transition-transform duration-200 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          </Button>
        </div>
      </div>

      <div className="border-t border-line bg-cream/50 px-6 py-6 sm:px-8">
        <h3 className="sr-only">Product details</h3>
        <dl className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <dt className="text-xs font-semibold uppercase tracking-[0.1em] text-muted">Category</dt>
            <dd className="mt-1 font-semibold text-forest">{product.category.name}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-[0.1em] text-muted">Unit</dt>
            <dd className="mt-1 font-semibold text-forest">{product.unit}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-[0.1em] text-muted">Store</dt>
            <dd className="mt-1 font-semibold text-forest">{store.name}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-[0.1em] text-muted">
              Availability
            </dt>
            <dd className="mt-1 font-semibold text-forest">{availabilityText}</dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
