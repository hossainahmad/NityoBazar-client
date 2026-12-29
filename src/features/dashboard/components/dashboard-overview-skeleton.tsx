import { Skeleton } from "@/components/ui/skeleton";

/** Loading placeholder shown inside the dashboard page while overview data loads. */
export function DashboardOverviewSkeleton() {
  return (
    <div className="space-y-8" aria-busy="true" aria-label="Loading order overview">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((card) => (
          <div key={card} className="rounded-2xl border border-line bg-paper p-5 shadow-soft">
            <Skeleton className="size-10 rounded-xl" />
            <Skeleton className="mt-4 h-7 w-16" />
            <Skeleton className="mt-2 h-4 w-28" />
          </div>
        ))}
      </div>

      <div className="space-y-3 rounded-2xl border border-line bg-paper p-5 shadow-soft sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-4 w-24" />
        </div>
        {[0, 1, 2].map((row) => (
          <div
            key={row}
            className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4"
          >
            <div className="space-y-2">
              <Skeleton className="h-4 w-44" />
              <Skeleton className="h-3 w-56 max-w-full" />
            </div>
            <Skeleton className="h-9 w-32 rounded-xl" />
          </div>
        ))}
      </div>
    </div>
  );
}
