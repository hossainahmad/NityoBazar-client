import { Skeleton } from "@/components/ui/skeleton";

/** Loading placeholder for a single order's details. */
export function OrderDetailSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading order details">
      <Skeleton className="h-4 w-28" />
      <div className="mt-4 space-y-3">
        <Skeleton className="h-3 w-24 rounded-full" />
        <Skeleton className="h-9 w-56 max-w-full" />
        <Skeleton className="h-4 w-72 max-w-full" />
      </div>

      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-6">
          {[0, 1].map((card) => (
            <div key={card} className="rounded-2xl border border-line bg-paper p-5 shadow-soft sm:p-6">
              <Skeleton className="h-6 w-44" />
              <div className="mt-5 space-y-4">
                {[0, 1, 2].map((row) => (
                  <div key={row} className="flex items-start gap-4">
                    <Skeleton className="size-16 shrink-0 rounded-xl" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-4 w-2/3" />
                      <Skeleton className="h-3 w-24" />
                    </div>
                    <Skeleton className="h-4 w-16" />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="space-y-4 rounded-2xl border border-line bg-paper p-6 shadow-soft">
          <Skeleton className="h-6 w-36" />
          <div className="space-y-3 pt-2">
            {[0, 1, 2, 3].map((row) => (
              <div key={row} className="flex justify-between gap-3">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-4 w-16" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
