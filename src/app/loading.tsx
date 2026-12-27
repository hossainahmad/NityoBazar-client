import { LoaderCircle } from "lucide-react";

import { Logo } from "@/components/brand/logo";

/** Branded initial loading state shown while the first route shell streams in. */
export default function RootLoading() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-cream px-6 text-center"
    >
      <Logo variant="full" className="h-12 w-auto" preload />
      <div className="flex items-center gap-2.5 text-sm font-semibold text-forest">
        <LoaderCircle className="size-4.5 animate-spin text-leaf-deep" aria-hidden="true" />
        Preparing your bazar…
      </div>
      <span className="sr-only">Loading NityoBazar</span>
    </div>
  );
}
