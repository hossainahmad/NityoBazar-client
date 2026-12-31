import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

type Tone = "light" | "dark";

function toneClasses(tone: Tone) {
  return tone === "dark"
    ? {
        card: "border-cream/10 bg-cream/5",
        block: "bg-cream/10",
        line: "bg-cream/15",
      }
    : {
        card: "border-line bg-paper",
        block: "bg-forest/10",
        line: "bg-forest/10",
      };
}

export function ProductCardSkeleton({ tone = "light" }: { tone?: Tone }) {
  const styles = toneClasses(tone);
  return (
    <div className={cn("flex h-full flex-col overflow-hidden rounded-md border", styles.card)}>
      <Skeleton className={cn("aspect-[4/3] w-full rounded-none", styles.block)} />
      <div className="flex flex-1 flex-col gap-2.5 p-4">
        <Skeleton className={cn("h-3 w-20 rounded-sm", styles.line)} />
        <Skeleton className={cn("h-5 w-4/5 rounded-sm", styles.line)} />
        <Skeleton className={cn("h-3 w-2/5 rounded-sm", styles.line)} />
        <Skeleton className={cn("mt-1 h-5 w-1/3 rounded-sm", styles.block)} />
        <div className="flex items-center justify-between gap-2 pt-1">
          <Skeleton className={cn("h-5 w-14 rounded-sm", styles.line)} />
          <Skeleton className={cn("h-3 w-16 rounded-sm", styles.line)} />
        </div>
        <Skeleton className={cn("mt-auto h-10 w-full rounded-md", styles.block)} />
      </div>
    </div>
  );
}

type ProductGridSkeletonProps = {
  count?: number;
  label?: string;
  tone?: Tone;
  className?: string;
};

/** Loading placeholder that mirrors the product grid dimensions. */
export function ProductGridSkeleton({
  count = 8,
  label = "Loading products",
  tone = "light",
  className,
}: ProductGridSkeletonProps) {
  return (
    <div role="status" aria-live="polite" className={cn("w-full", className)}>
      <span className="sr-only">{label}</span>
      <div aria-hidden="true" className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
        {Array.from({ length: count }, (_, index) => (
          <ProductCardSkeleton key={index} tone={tone} />
        ))}
      </div>
    </div>
  );
}

export function CategoryGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div role="status" aria-live="polite">
      <span className="sr-only">Loading categories</span>
      <div aria-hidden="true" className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: count }, (_, index) => (
          <div key={index} className="relative overflow-hidden rounded-md border border-line bg-paper">
            <Skeleton className="aspect-[4/3] w-full rounded-none bg-forest/10" />
            <div className="space-y-2 p-4">
              <Skeleton className="h-5 w-2/3 rounded-sm bg-forest/10" />
              <Skeleton className="h-3 w-1/3 rounded-sm bg-forest/10" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function StoreGridSkeleton({ count = 5 }: { count?: number }) {
  return (
    <div role="status" aria-live="polite">
      <span className="sr-only">Loading stores</span>
      <div aria-hidden="true" className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: count }, (_, index) => (
          <div
            key={index}
            className={cn(
              "flex h-full flex-col overflow-hidden rounded-md border border-line bg-paper",
              index === 0 && "sm:col-span-2 lg:col-span-1",
            )}
          >
            <Skeleton className="aspect-[16/9] w-full rounded-none bg-forest/10" />
            <div className="flex flex-1 flex-col gap-3 p-5">
              <Skeleton className="h-5 w-3/5 rounded-md bg-forest/10" />
              <Skeleton className="h-3 w-full rounded-full bg-forest/10" />
              <Skeleton className="h-3 w-4/5 rounded-full bg-forest/10" />
              <div className="mt-auto grid grid-cols-3 gap-2 border-t border-line pt-4">
                <Skeleton className="h-9 w-full rounded-lg bg-forest/10" />
                <Skeleton className="h-9 w-full rounded-lg bg-forest/10" />
                <Skeleton className="h-9 w-full rounded-lg bg-forest/10" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Loading state for the shop page: filter rail plus result grid. */
export function ShopSkeleton() {
  return (
    <div role="status" aria-live="polite" className="grid gap-8 lg:grid-cols-[17rem_1fr]">
      <span className="sr-only">Loading shop</span>
      <div aria-hidden="true" className="h-fit rounded-md border border-line bg-paper p-5">
        <div className="space-y-5">
          {Array.from({ length: 5 }, (_, index) => (
            <div key={index} className="space-y-2">
              <Skeleton className="h-4 w-24 rounded-sm bg-forest/10" />
              <Skeleton className="h-11 w-full rounded-md bg-forest/10" />
            </div>
          ))}
          <Skeleton className="h-11 w-full rounded-md bg-forest/10" />
        </div>
      </div>
      <div aria-hidden="true" className="space-y-5">
        <div className="flex items-center justify-between gap-4">
          <Skeleton className="h-5 w-48 rounded-sm bg-forest/10" />
          <Skeleton className="h-11 w-40 rounded-md bg-forest/10" />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 12 }, (_, index) => (
            <ProductCardSkeleton key={index} />
          ))}
        </div>
      </div>
    </div>
  );
}

/** Loading state for the product detail page. */
export function ProductDetailSkeleton() {
  return (
    <div role="status" aria-live="polite" className="container-page py-10 sm:py-14">
      <span className="sr-only">Loading product</span>
      <div aria-hidden="true" className="space-y-8">
        <Skeleton className="h-4 w-64 rounded-sm bg-forest/10" />
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)]">
          <div className="space-y-3">
            <div className="rounded-md border border-line bg-paper p-2 sm:p-3">
              <Skeleton className="aspect-square w-full rounded-sm bg-forest/10 sm:aspect-[4/3]" />
            </div>
            <div className="flex gap-2.5">
              <Skeleton className="size-16 rounded-sm bg-forest/10" />
              <Skeleton className="size-16 rounded-sm bg-forest/10" />
            </div>
          </div>
          <div className="space-y-4">
            <Skeleton className="h-6 w-28 rounded-sm bg-forest/10" />
            <Skeleton className="h-11 w-4/5 rounded-sm bg-forest/10" />
            <Skeleton className="h-4 w-40 rounded-sm bg-forest/10" />
            <Skeleton className="h-16 w-full rounded-sm bg-forest/10" />
            <div className="space-y-2 pt-2">
              <Skeleton className="h-4 w-full rounded-sm bg-forest/10" />
              <Skeleton className="h-4 w-11/12 rounded-sm bg-forest/10" />
              <Skeleton className="h-4 w-3/4 rounded-sm bg-forest/10" />
            </div>
            <Skeleton className="h-40 w-full rounded-md bg-forest/10" />
          </div>
        </div>
      </div>
    </div>
  );
}

/** Loading state for the public store profile page. */
export function StoreDetailSkeleton() {
  return (
    <div role="status" aria-live="polite" className="container-page py-10 sm:py-14">
      <span className="sr-only">Loading store</span>
      <div aria-hidden="true" className="space-y-10">
        <div className="space-y-4">
          <Skeleton className="aspect-[16/7] w-full rounded-md bg-forest/10 sm:aspect-[16/5]" />
          <div className="space-y-3 rounded-md border border-line bg-paper p-6">
            <Skeleton className="h-8 w-64 rounded-sm bg-forest/10" />
            <Skeleton className="h-4 w-full max-w-xl rounded-sm bg-forest/10" />
            <Skeleton className="h-4 w-2/3 rounded-sm bg-forest/10" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {Array.from({ length: 8 }, (_, index) => (
            <ProductCardSkeleton key={index} />
          ))}
        </div>
      </div>
    </div>
  );
}
