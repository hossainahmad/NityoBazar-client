import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

type SectionHeadingProps = {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  align?: "left" | "center";
  tone?: "light" | "dark";
  as?: "h1" | "h2" | "h3";
  className?: string;
  id?: string;
};

/** Consistent section heading: pill eyebrow, display title, supporting copy. */
export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "left",
  tone = "light",
  as: Heading = "h2",
  className,
  id,
}: SectionHeadingProps) {
  const isDark = tone === "dark";

  return (
    <div
      className={cn(
        "flex max-w-2xl flex-col gap-4",
        align === "center" && "mx-auto items-center text-center",
        className,
      )}
    >
      {eyebrow ? (
        <p
          className={cn(
            "inline-flex w-fit items-center gap-2 rounded-full px-3 py-1.5 text-overline uppercase",
            align === "center" && "justify-center",
            isDark
              ? "border border-gold/40 text-gold-soft"
              : "bg-leaf-soft text-leaf-deep",
          )}
        >
          <span
            aria-hidden="true"
            className={cn("size-1.5 rounded-full", isDark ? "bg-gold" : "bg-current")}
          />
          {eyebrow}
        </p>
      ) : null}
      <Heading id={id} className={cn("text-title", isDark ? "text-cream" : "text-forest")}>
        {title}
      </Heading>
      {description ? (
        <p className={cn("text-base leading-relaxed sm:text-lg", isDark ? "text-cream/80" : "text-muted")}>
          {description}
        </p>
      ) : null}
    </div>
  );
}
