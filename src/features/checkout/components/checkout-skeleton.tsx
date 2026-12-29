import { Skeleton } from "@/components/ui/skeleton";

/** Loading placeholder for the checkout page (also the server Suspense fallback). */
export function CheckoutSkeleton() {
  return (
    <div className="container-page py-10 sm:py-14" aria-busy="true" aria-label="Loading checkout">
      <div className="space-y-3">
        <Skeleton className="h-3 w-24 rounded-full" />
        <Skeleton className="h-9 w-44" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>

      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-6 rounded-2xl border border-line bg-paper p-5 shadow-soft sm:p-6">
          <Skeleton className="h-6 w-48" />
          <div className="grid gap-4 sm:grid-cols-2">
            {[0, 1, 2, 3].map((field) => (
              <div key={field} className="space-y-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-11 w-full rounded-xl" />
              </div>
            ))}
          </div>
          <div className="space-y-2">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-24 w-full rounded-xl" />
          </div>
          <Skeleton className="h-12 w-48 rounded-xl" />
        </div>

        <div className="space-y-4 rounded-2xl border border-line bg-paper p-6 shadow-soft">
          <Skeleton className="h-6 w-40" />
          <div className="space-y-3 pt-2">
            {[0, 1, 2, 3].map((row) => (
              <div key={row} className="flex justify-between gap-3">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-4 w-16" />
              </div>
            ))}
          </div>
          <Skeleton className="h-11 w-full rounded-xl" />
        </div>
      </div>
    </div>
  );
}
