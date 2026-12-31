import { ArrowUpRight, MapPin } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import type { StoreSummary } from "@/lib/catalogue";
import { getStorePath } from "@/lib/routes";
import { cn } from "@/lib/utils";

type StoreCardProps = {
  store: StoreSummary;
  className?: string;
};

/** Storefront card linking to the public store profile. */
export function StoreCard({ store, className }: StoreCardProps) {
  const initial = store.name.trim().charAt(0).toUpperCase() || "N";

  return (
    <article
      data-store-card={store.slug}
      className={cn(
        "group relative flex h-full flex-col overflow-hidden rounded-md border border-line bg-paper",
        "transition-colors duration-200 hover:border-forest/45",
        className,
      )}
    >
      <div className="relative aspect-[16/9] overflow-hidden border-b border-line bg-forest-deep">
        {store.coverUrl ? (
          <Image
            src={store.coverUrl}
            alt=""
            fill
            unoptimized
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
        ) : (
          <div aria-hidden="true" className="surface-dots-light absolute inset-0 opacity-70" />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-forest-deep/75 via-forest-deep/15 to-transparent"
        />
        <span
          aria-hidden="true"
          className="absolute left-4 top-4 flex size-11 items-center justify-center rounded-sm border border-gold-deep/40 bg-gold font-display text-lg font-extrabold text-forest-deep"
        >
          {initial}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-2.5 p-5">
        <h3 className="font-display text-xl font-bold leading-snug tracking-[-0.01em] text-forest">
          <Link
            href={getStorePath(store.slug)}
            className="rounded-sm after:absolute after:inset-0 after:rounded-md focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-gold"
          >
            {store.name}
          </Link>
        </h3>

        {store.description ? (
          <p className="line-clamp-2 text-sm leading-relaxed text-muted">{store.description}</p>
        ) : null}

        <p className="flex items-start gap-1.5 text-xs leading-relaxed text-muted">
          <MapPin className="mt-0.5 size-3.5 shrink-0 text-leaf-deep" aria-hidden="true" />
          <span>{store.address}</span>
        </p>

        <dl className="mt-auto grid grid-cols-3 gap-2 border-t border-line pt-4 text-center">
          <div>
            <dt className="text-[0.625rem] font-bold uppercase tracking-[0.12em] text-muted">
              Products
            </dt>
            <dd className="mt-1 font-display text-lg font-bold leading-none text-forest">
              {store.productCount}
            </dd>
          </div>
          <div>
            <dt className="text-[0.625rem] font-bold uppercase tracking-[0.12em] text-muted">
              In stock
            </dt>
            <dd className="mt-1 font-display text-lg font-bold leading-none text-forest">
              {store.inStockCount}
            </dd>
          </div>
          <div>
            <dt className="text-[0.625rem] font-bold uppercase tracking-[0.12em] text-muted">
              Aisles
            </dt>
            <dd className="mt-1 font-display text-lg font-bold leading-none text-forest">
              {store.categoryCount}
            </dd>
          </div>
        </dl>

        <span className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-forest transition-colors group-hover:text-leaf-deep">
          Visit store
          <ArrowUpRight
            className="size-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            aria-hidden="true"
          />
        </span>
      </div>
    </article>
  );
}
