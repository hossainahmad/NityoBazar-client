import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type EmptyStateProps = {
  icon: LucideIcon;
  title: string;
  description: string;
  eyebrow?: string;
  actions?: ReactNode;
  titleAs?: "h1" | "h2" | "h3";
  tone?: "light" | "dark";
  className?: string;
};

/**
 * Shared empty / placeholder / zero-data state. Used for empty carts, no
 * orders, no search results, no transactions and Phase 2 placeholder pages.
 */
export function EmptyState({
  icon: Icon,
  title,
  description,
  eyebrow,
  actions,
  titleAs: Heading = "h2",
  tone = "light",
  className,
}: EmptyStateProps) {
  const isDark = tone === "dark";

  return (
    <div
      className={cn(
        "mx-auto flex w-full max-w-xl flex-col items-center gap-5 text-center",
        className,
      )}
    >
      <div
        className={cn(
          "relative flex size-16 items-center justify-center rounded-2xl border shadow-soft",
          isDark
            ? "border-cream/10 bg-cream/8 text-gold"
            : "border-forest/10 bg-leaf-soft text-forest",
        )}
      >
        <Icon className="size-7" strokeWidth={1.75} aria-hidden="true" />
        <span
          aria-hidden="true"
          className="absolute -right-1.5 -top-1.5 size-3.5 rounded-full border-2 border-cream bg-gold"
        />
      </div>
      {eyebrow ? (
        <Badge variant="gold" className="uppercase tracking-[0.14em]">
          {eyebrow}
        </Badge>
      ) : null}
      <div className="flex flex-col gap-2.5">
        <Heading className={cn("text-heading", isDark ? "text-cream" : "text-forest")}>{title}</Heading>
        <p className={cn("text-[0.95rem] leading-relaxed", isDark ? "text-cream/80" : "text-muted")}>
          {description}
        </p>
      </div>
      {actions ? <div className="mt-1 flex flex-wrap items-center justify-center gap-3">{actions}</div> : null}
    </div>
  );
}
