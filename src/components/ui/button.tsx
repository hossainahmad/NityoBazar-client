import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { LoaderCircle } from "lucide-react";
import type * as React from "react";

import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  [
    "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-md border border-transparent text-sm font-semibold tracking-[-0.005em]",
    "transition-[background-color,border-color,color,box-shadow,transform] duration-200 ease-out select-none",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-cream",
    "disabled:pointer-events-none disabled:opacity-55",
    "[&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  ],
  {
    variants: {
      variant: {
        primary:
          "border-forest-dark bg-forest text-cream hover:bg-forest-dark active:translate-y-px",
        secondary:
          "border-forest/30 bg-paper text-forest hover:border-forest hover:bg-forest-soft/70 active:translate-y-px",
        accent:
          "border-gold-deep/35 bg-gold text-forest-deep hover:bg-gold/90 active:translate-y-px",
        outline: "border-forest/25 bg-transparent text-forest hover:bg-forest/5",
        ghost: "border-transparent text-forest hover:bg-forest/6",
        destructive: "border-transparent bg-danger text-white hover:bg-[#971c13] active:translate-y-px",
        link: "h-auto rounded-sm border-transparent px-0 text-forest underline-offset-4 hover:underline",
      },
      size: {
        sm: "h-9 gap-1.5 px-3.5 text-[0.8125rem]",
        default: "h-11 px-5",
        lg: "h-12 px-6 text-[0.9375rem]",
        icon: "size-11 [&_svg]:size-5",
        "icon-sm": "size-9",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "default",
    },
  },
);

export type ButtonProps = React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    /** Render the single child element (for example a Next.js Link) with button styling. */
    asChild?: boolean;
    /** Shows a spinner, disables the button and sets aria-busy. */
    loading?: boolean;
  };

export function Button({
  className,
  variant,
  size,
  asChild = false,
  loading = false,
  disabled,
  children,
  type = "button",
  ...props
}: ButtonProps) {
  const classes = cn(buttonVariants({ variant, size }), className);

  if (asChild) {
    return (
      <Slot className={classes} {...props}>
        {children}
      </Slot>
    );
  }

  return (
    <button
      type={type}
      className={classes}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : null}
      {children}
    </button>
  );
}
