import { Skeleton } from "@/components/ui/skeleton";

/** Loading placeholder shared by admin workspace Suspense boundaries. */
export function AdminSkeleton() {
  return (
    <div
      className="space-y-6"
      aria-busy="true"
      aria-label="Loading administrator workspace"
    >
      <div className="grid gap-3 rounded-2xl border border-line bg-paper p-5 shadow-soft sm:grid-cols-[minmax(0,1fr)_14rem_auto] sm:items-end">
        <div className="space-y-2">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-11 w-full rounded-xl" />
        </div>
        <div className="space-y-2">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-11 w-full rounded-xl" />
        </div>
        <Skeleton className="h-11 w-28 rounded-xl" />
      </div>
      <div className="space-y-3">
        {[0, 1, 2].map((row) => (
          <div
            key={row}
            className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-paper p-5 shadow-soft"
          >
            <div className="flex items-center gap-3">
              <Skeleton className="size-11 rounded-xl" />
              <div className="space-y-2">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-3 w-56" />
              </div>
            </div>
            <Skeleton className="h-9 w-28 rounded-xl" />
          </div>
        ))}
      </div>
    </div>
  );
}
