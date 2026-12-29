import { Skeleton } from "@/components/ui/skeleton";

/** Loading placeholder for the profile settings page. */
export function ProfileSkeleton() {
  return (
    <div className="container-page py-10 sm:py-14" aria-busy="true" aria-label="Loading profile">
      <div className="space-y-3">
        <Skeleton className="h-3 w-24 rounded-full" />
        <Skeleton className="h-9 w-56 max-w-full" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>
      <div className="mt-6 flex gap-4 border-b border-line pb-3">
        <Skeleton className="h-9 w-28 rounded-lg" />
        <Skeleton className="h-9 w-24 rounded-lg" />
        <Skeleton className="h-9 w-24 rounded-lg" />
      </div>

      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-6">
          {[0, 1].map((card) => (
            <div key={card} className="space-y-4 rounded-2xl border border-line bg-paper p-5 shadow-soft sm:p-6">
              <Skeleton className="h-6 w-44" />
              <Skeleton className="h-4 w-2/3" />
              <div className="space-y-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-11 w-full rounded-xl" />
              </div>
              <div className="space-y-2">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-11 w-full rounded-xl" />
              </div>
              <Skeleton className="h-11 w-32 rounded-xl" />
            </div>
          ))}
        </div>
        <div className="space-y-4 rounded-2xl border border-line bg-paper p-6 shadow-soft">
          <Skeleton className="mx-auto size-20 rounded-full" />
          <Skeleton className="mx-auto h-5 w-36" />
          <Skeleton className="mx-auto h-4 w-44" />
          <Skeleton className="h-20 w-full rounded-xl" />
        </div>
      </div>
    </div>
  );
}
