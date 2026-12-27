import type * as React from "react";

import { cn } from "@/lib/utils";

export function Input({ className, type = "text", ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "flex h-11 w-full rounded-xl border border-line-strong bg-paper px-3.5 text-base text-ink shadow-[inset_0_1px_2px_rgba(19,35,27,0.04)] transition-[border-color,box-shadow] duration-150",
        "placeholder:text-muted/80",
        "focus-visible:border-forest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest/20",
        "disabled:cursor-not-allowed disabled:bg-cream-deep/60 disabled:opacity-65",
        "aria-invalid:border-danger aria-invalid:ring-danger/15",
        "file:mr-3 file:border-0 file:bg-transparent file:text-sm file:font-semibold file:text-forest",
        className,
      )}
      {...props}
    />
  );
}
