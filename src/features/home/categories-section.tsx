import {
  Apple,
  ArrowRight,
  Carrot,
  Coffee,
  CookingPot,
  Egg,
  Fish,
  ShoppingBasket,
  SprayCan,
  Store,
  Wheat,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";

import { EmptyState } from "@/components/shared/empty-state";
import { Reveal } from "@/components/shared/reveal";
import { SectionHeading } from "@/components/shared/section-heading";
import { Button } from "@/components/ui/button";
import { SectionError } from "@/features/catalogue/components/data-error";
import { CategoryGridSkeleton } from "@/features/catalogue/components/skeletons";
import { fetchCategories, type CategorySummary } from "@/lib/catalogue";
import { buildShopHref } from "@/lib/shop-params";

const glyphClass = "size-5";

/**
 * Static glyph switch for category icon keys. Keeping each icon as a fixed
 * element (rather than selecting a component into a local variable inside
 * render) avoids remounting icons across re-renders.
 */
function CategoryGlyph({ icon }: { icon: string | null }) {
  switch (icon) {
    case "carrot":
      return <Carrot className={glyphClass} strokeWidth={1.9} aria-hidden="true" />;
    case "apple":
      return <Apple className={glyphClass} strokeWidth={1.9} aria-hidden="true" />;
    case "wheat":
      return <Wheat className={glyphClass} strokeWidth={1.9} aria-hidden="true" />;
    case "cooking-pot":
      return <CookingPot className={glyphClass} strokeWidth={1.9} aria-hidden="true" />;
    case "egg":
      return <Egg className={glyphClass} strokeWidth={1.9} aria-hidden="true" />;
    case "coffee":
      return <Coffee className={glyphClass} strokeWidth={1.9} aria-hidden="true" />;
    case "fish":
      return <Fish className={glyphClass} strokeWidth={1.9} aria-hidden="true" />;
    case "spray-can":
      return <SprayCan className={glyphClass} strokeWidth={1.9} aria-hidden="true" />;
    default:
      return <ShoppingBasket className={glyphClass} strokeWidth={1.9} aria-hidden="true" />;
  }
}

function CategoryCard({ category }: { category: CategorySummary }) {
  const href = buildShopHref({ category: category.slug });

  return (
    <Link
      href={href}
      className="group relative flex aspect-[4/3] flex-col justify-between overflow-hidden rounded-2xl border border-forest-deep/10 bg-forest-deep p-4 text-cream shadow-soft transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lift focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-paper sm:p-5"
    >
      {category.imageUrl ? (
        <Image
          src={category.imageUrl}
          alt=""
          fill
          unoptimized
          sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
          className="object-cover opacity-80 transition-transform duration-500 ease-out group-hover:scale-[1.05]"
        />
      ) : (
        <span aria-hidden="true" className="surface-dots-light absolute inset-0 opacity-70" />
      )}
      <span
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-forest-deep via-forest-deep/45 to-forest-deep/5"
      />

      <span className="relative flex size-10 items-center justify-center rounded-xl bg-paper/95 text-forest shadow-soft backdrop-blur">
        <CategoryGlyph icon={category.icon} />
      </span>

      <span className="relative block">
        <span className="block font-display text-lg font-bold leading-snug tracking-[-0.01em] text-cream sm:text-xl">
          {category.name}
        </span>
        <span className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-cream/85">
          {category.productCount} {category.productCount === 1 ? "product" : "products"}
          <ArrowRight
            className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </span>
      </span>
    </Link>
  );
}

async function Categories() {
  let categories: CategorySummary[] | null = null;
  try {
    categories = await fetchCategories();
  } catch {
    categories = null;
  }

  if (categories === null) {
    return (
      <SectionError
        title="We couldn't load the categories."
        description="The category list is temporarily unavailable. Please try again in a moment."
      />
    );
  }

  if (categories.length === 0) {
    return (
      <EmptyState
        icon={Store}
        title="Categories are being organised."
        description="Our aisles are opening shortly. In the meantime you can browse every product in the shop."
        actions={
          <Button asChild variant="secondary">
            <Link href="/shop">Browse the shop</Link>
          </Button>
        }
      />
    );
  }

  return (
    <Reveal delay={0.05}>
      <ul role="list" className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {categories.map((category) => (
          <li key={category.id} className="h-full">
            <CategoryCard category={category} />
          </li>
        ))}
      </ul>
    </Reveal>
  );
}

/** Shop-by-category tile grid. */
export function CategoriesSection() {
  return (
    <section
      aria-labelledby="categories-heading"
      className="border-y border-line bg-paper py-16 sm:py-20 lg:py-24"
    >
      <div className="container-page">
        <Reveal>
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <SectionHeading
              eyebrow="Shop by category"
              id="categories-heading"
              title="Every aisle, one place."
              description="Jump straight to the aisle you need — from fresh vegetables and fruit to rice, spices, dairy and home care."
            />
            <Button asChild variant="secondary" className="group w-fit shrink-0">
              <Link href="/shop">
                Browse everything
                <ArrowRight
                  className="transition-transform duration-200 group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
            </Button>
          </div>
        </Reveal>

        <div className="mt-10">
          <Suspense fallback={<CategoryGridSkeleton count={8} />}>
            <Categories />
          </Suspense>
        </div>
      </div>
    </section>
  );
}
