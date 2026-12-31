import { cva, type VariantProps } from "class-variance-authority";
import type * as React from "react";

import { cn } from "@/lib/utils";

export const badgeVariants = cva(
  "inline-flex w-fit shrink-0 items-center gap-1.5 whitespace-nowrap rounded-sm border px-2 py-1 text-[0.6875rem] font-bold uppercase leading-none tracking-[0.08em] [&_svg]:size-3.5 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "border-forest/10 bg-forest-soft text-forest",
        leaf: "border-leaf/25 bg-leaf-soft text-leaf-deep",
        gold: "border-gold/40 bg-gold-soft text-gold-deep",
        outline: "border-line-strong bg-transparent text-forest",
        muted: "border-line bg-cream-deep/70 text-muted",
        success: "border-success/20 bg-success-soft text-success",
        warning: "border-warning/20 bg-warning-soft text-warning",
        danger: "border-danger/20 bg-danger-soft text-danger",
        solid: "border-forest bg-forest text-cream",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export type BadgeProps = React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>;

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span data-slot="badge" className={cn(badgeVariants({ variant }), className)} {...props} />;
}
