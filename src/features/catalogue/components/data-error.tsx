import { CloudOff } from "lucide-react";

import { EmptyState } from "@/components/shared/empty-state";
import { RetryButton } from "@/features/catalogue/components/retry-button";
import { cn } from "@/lib/utils";

type DataErrorProps = {
  title?: string;
  description?: string;
  eyebrow?: string;
  tone?: "light" | "dark";
  titleAs?: "h1" | "h2" | "h3";
  className?: string;
};

/**
 * Full-panel error state for catalogue data that could not be loaded.
 * Never falls back to fake products — it says what happened and offers retry.
 */
export function DataError({
  title = "We couldn't load this right now.",
  description = "The NityoBazar catalogue is temporarily unavailable. Check your connection and try again.",
  eyebrow = "Connection interrupted",
  tone = "light",
  titleAs = "h2",
  className,
}: DataErrorProps) {
  const isDark = tone === "dark";

  return (
    <div
      className={cn(
        "rounded-3xl border px-6 py-10 shadow-soft sm:px-10 sm:py-12",
        isDark ? "border-cream/10 bg-forest-deep text-cream" : "border-line bg-paper",
        className,
      )}
    >
      <EmptyState
        icon={CloudOff}
        eyebrow={eyebrow}
        title={title}
        description={description}
        tone={tone}
        titleAs={titleAs}
        actions={<RetryButton variant={isDark ? "accent" : "secondary"} label="Try again" />}
      />
    </div>
  );
}

type SectionErrorProps = {
  title?: string;
  description?: string;
  tone?: "light" | "dark";
  className?: string;
};

/** Compact inline error for a single suspended homepage/catalogue section. */
export function SectionError({
  title = "We couldn't load this section.",
  description = "The latest catalogue data is temporarily unavailable. Please try again.",
  tone = "light",
  className,
}: SectionErrorProps) {
  const isDark = tone === "dark";

  return (
    <div
      role="group"
      aria-label={title}
      className={cn(
        "flex flex-col items-start gap-4 rounded-2xl border p-5 shadow-soft sm:flex-row sm:items-center sm:justify-between sm:p-6",
        isDark ? "border-cream/10 bg-cream/5" : "border-line bg-paper",
        className,
      )}
    >
      <div className="flex items-start gap-3.5">
        <span
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-xl",
            isDark ? "border border-gold/40 text-gold" : "bg-gold-soft text-gold-deep",
          )}
        >
          <CloudOff className="size-5" aria-hidden="true" />
        </span>
        <div>
          <p className={cn("text-sm font-bold", isDark ? "text-cream" : "text-forest")}>{title}</p>
          <p className={cn("mt-1 text-sm leading-relaxed", isDark ? "text-cream/75" : "text-muted")}>
            {description}
          </p>
        </div>
      </div>
      <RetryButton
        variant={isDark ? "accent" : "secondary"}
        size="sm"
        className="shrink-0"
        label="Try again"
      />
    </div>
  );
}
