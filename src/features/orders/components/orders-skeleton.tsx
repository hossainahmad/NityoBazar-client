import { Skeleton } from "@/components/ui/skeleton";

/** Loading placeholder for the order history list. */
export function OrdersListSkeleton() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Loading orders">
      {[0, 1, 2].map((card) => (
        <div key={card} className="rounded-2xl border border-line bg-paper p-5 shadow-soft sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-2">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-3 w-56 max-w-full" />
            </div>
            <Skeleton className="h-6 w-24 rounded-full" />
          </div>
          <div className="mt-4 space-y-3 border-t border-line pt-4">
            {[0, 1].map((row) => (
              <div key={row} className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-2">
                  <Skeleton className="h-4 w-36" />
                  <Skeleton className="h-3 w-48 max-w-full" />
                </div>
                <Skeleton className="h-9 w-28 rounded-xl" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
