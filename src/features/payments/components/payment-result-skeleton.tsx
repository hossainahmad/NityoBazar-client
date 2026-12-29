import { Skeleton } from "@/components/ui/skeleton";

/** Loading placeholder for the payment result page. */
export function PaymentResultSkeleton() {
  return (
    <div className="container-page py-10 sm:py-14" aria-busy="true" aria-label="Loading payment status">
      <div className="mx-auto max-w-2xl space-y-4">
        <Skeleton className="h-3 w-24 rounded-full" />
        <Skeleton className="h-9 w-64 max-w-full" />
        <Skeleton className="h-4 w-80 max-w-full" />
        <div className="mt-6 space-y-4 rounded-2xl border border-line bg-paper p-6 shadow-soft">
          <Skeleton className="size-14 rounded-2xl" />
          <Skeleton className="h-7 w-56" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-4/5" />
          <div className="space-y-2.5 pt-3">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-4 w-48" />
            <Skeleton className="h-4 w-36" />
          </div>
          <div className="flex gap-3 pt-2">
            <Skeleton className="h-11 w-36 rounded-xl" />
            <Skeleton className="h-11 w-36 rounded-xl" />
          </div>
        </div>
      </div>
    </div>
  );
}
