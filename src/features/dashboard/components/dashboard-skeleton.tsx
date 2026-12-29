import { Skeleton } from "@/components/ui/skeleton";

/** Loading placeholder shared by dashboard server Suspense boundaries. */
export function DashboardSkeleton() {
  return (
    <div className="container-page py-10 sm:py-14" aria-busy="true" aria-label="Loading dashboard">
      <div className="space-y-3">
        <Skeleton className="h-3 w-24 rounded-full" />
        <Skeleton className="h-9 w-64 max-w-full" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>
      <div className="mt-6 flex gap-4 border-b border-line pb-3">
        <Skeleton className="h-9 w-28 rounded-lg" />
        <Skeleton className="h-9 w-24 rounded-lg" />
        <Skeleton className="h-9 w-24 rounded-lg" />
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((card) => (
          <div key={card} className="rounded-2xl border border-line bg-paper p-5 shadow-soft">
            <Skeleton className="size-10 rounded-xl" />
            <Skeleton className="mt-4 h-7 w-16" />
            <Skeleton className="mt-2 h-4 w-28" />
          </div>
        ))}
      </div>

      <div className="mt-8 space-y-3 rounded-2xl border border-line bg-paper p-5 shadow-soft sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-9 w-28 rounded-xl" />
        </div>
        {[0, 1, 2].map((row) => (
          <div key={row} className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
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
