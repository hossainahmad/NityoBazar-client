import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";

import { getPaginationItems } from "@/lib/shop-params";
import { cn } from "@/lib/utils";

type CataloguePaginationProps = {
  currentPage: number;
  totalPages: number;
  hrefForPage: (page: number) => string;
  className?: string;
};

const baseItem =
  "inline-flex h-10 min-w-10 items-center justify-center gap-1.5 rounded-xl border px-3 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-cream";
const interactiveItem = "border-line bg-paper text-forest hover:border-forest/30 hover:bg-leaf-soft/60";
const disabledItem = "border-line/70 bg-transparent text-muted/60";

/**
 * Server-rendered pagination using real links, so every page is crawlable,
 * shareable and works without JavaScript. Preserves active filters through
 * the caller's `hrefForPage`.
 */
export function CataloguePagination({
  currentPage,
  totalPages,
  hrefForPage,
  className,
}: CataloguePaginationProps) {
  if (!Number.isFinite(totalPages) || totalPages <= 1) return null;

  const total = Math.floor(totalPages);
  const current = Math.min(Math.max(1, Math.floor(currentPage)), total);
  const items = getPaginationItems(current, total);

  return (
    <nav aria-label="Pagination" className={cn("flex flex-wrap items-center justify-center gap-2", className)}>
      {current > 1 ? (
        <Link
          href={hrefForPage(current - 1)}
          rel="prev"
          aria-label="Previous page"
          className={cn(baseItem, interactiveItem)}
        >
          <ChevronLeft className="size-4" aria-hidden="true" />
          <span className="hidden sm:inline">Previous</span>
        </Link>
      ) : (
        <span role="link" aria-disabled="true" aria-label="Previous page" className={cn(baseItem, disabledItem)}>
          <ChevronLeft className="size-4" aria-hidden="true" />
          <span className="hidden sm:inline">Previous</span>
        </span>
      )}

      <ul role="list" className="flex flex-wrap items-center justify-center gap-1.5">
        {items.map((item, index) =>
          item === "ellipsis" ? (
            <li key={`ellipsis-${index}`} aria-hidden="true" className="px-1 text-sm font-semibold text-muted">
              …
            </li>
          ) : (
            <li key={item}>
              {item === current ? (
                <span
                  aria-current="page"
                  className={cn(baseItem, "border-forest bg-forest text-cream")}
                >
                  <span className="sr-only">Page </span>
                  {item}
                </span>
              ) : (
                <Link
                  href={hrefForPage(item)}
                  aria-label={`Page ${item}`}
                  className={cn(baseItem, interactiveItem)}
                >
                  {item}
                </Link>
              )}
            </li>
          ),
        )}
      </ul>

      {current < total ? (
        <Link
          href={hrefForPage(current + 1)}
          rel="next"
          aria-label="Next page"
          className={cn(baseItem, interactiveItem)}
        >
          <span className="hidden sm:inline">Next</span>
          <ChevronRight className="size-4" aria-hidden="true" />
        </Link>
      ) : (
        <span role="link" aria-disabled="true" aria-label="Next page" className={cn(baseItem, disabledItem)}>
          <span className="hidden sm:inline">Next</span>
          <ChevronRight className="size-4" aria-hidden="true" />
        </span>
      )}
    </nav>
  );
}
