import { ChevronDown } from "lucide-react";
import type * as React from "react";

import { cn } from "@/lib/utils";

export type SelectProps = React.ComponentProps<"select">;

/**
 * Styled native `<select>` — familiar mobile pickers, full keyboard support and
 * real form semantics. `className` sizes/styles the wrapper; the control fills it.
 */
export function Select({ className, children, ...props }: SelectProps) {
  return (
    <div className={cn("relative", className)}>
      <select
        data-slot="select"
        className={cn(
          "h-11 w-full appearance-none rounded-xl border border-line-strong bg-paper pl-3.5 pr-10 text-sm font-medium text-ink shadow-[inset_0_1px_2px_rgba(19,35,27,0.04)] transition-[border-color,box-shadow] duration-150",
          "focus-visible:border-forest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest/20",
          "disabled:cursor-not-allowed disabled:bg-cream-deep/60 disabled:opacity-65",
          "aria-invalid:border-danger aria-invalid:ring-danger/15",
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-muted"
      />
    </div>
  );
}
