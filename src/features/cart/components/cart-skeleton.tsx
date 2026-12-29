import { Skeleton } from "@/components/ui/skeleton";

/** Loading placeholder for the cart page (also the server Suspense fallback). */
export function CartSkeleton() {
  return (
    <div className="container-page py-10 sm:py-14" aria-busy="true" aria-label="Loading your cart">
      <div className="space-y-3">
        <Skeleton className="h-3 w-24 rounded-full" />
        <Skeleton className="h-9 w-48" />
        <Skeleton className="h-4 w-72 max-w-full" />
      </div>

      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-6">
          {[0, 1].map((section) => (
            <div key={section} className="rounded-2xl border border-line bg-paper p-5 shadow-soft sm:p-6">
              <div className="flex items-center gap-3">
                <Skeleton className="size-11 rounded-xl" />
                <div className="space-y-2">
                  <Skeleton className="h-5 w-40" />
                  <Skeleton className="h-3 w-56 max-w-full" />
                </div>
              </div>
              <ul className="mt-5 space-y-4">
                {[0, 1].map((row) => (
                  <li key={row} className="flex items-start gap-4 border-t border-line pt-4 first:border-t-0 first:pt-0">
                    <Skeleton className="size-20 shrink-0 rounded-xl" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-4 w-2/3" />
                      <Skeleton className="h-3 w-24" />
                      <Skeleton className="h-4 w-20" />
                    </div>
                    <Skeleton className="h-10 w-28 rounded-xl" />
                  </li>
                ))}
              </ul>
            </div>
          ))}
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
          <Skeleton className="h-12 w-full rounded-xl" />
          <Skeleton className="h-10 w-full rounded-xl" />
        </div>
      </div>
    </div>
  );
}
