import type { LucideIcon } from "lucide-react";
import Link from "next/link";

import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type ComingSoonProps = {
  icon: LucideIcon;
  eyebrow: string;
  title: string;
  description: string;
  /** Primary call to action — always a real, working route. */
  primaryAction?: { label: string; href: string };
  secondaryAction?: { label: string; href: string };
  className?: string;
};

/**
 * Honest placeholder for routes whose feature phase has not landed yet
 * (shop/cart/auth pages built in Phases 4–5). Every action leads to a working
 * route, and the page clearly states that the feature is not live yet.
 */
export function ComingSoon({
  icon,
  eyebrow,
  title,
  description,
  primaryAction = { label: "Back to home", href: "/" },
  secondaryAction,
  className,
}: ComingSoonProps) {
  return (
    <section className={cn("relative flex flex-1 items-center overflow-hidden py-20 sm:py-28", className)}>
      <div
        aria-hidden="true"
        className="surface-dots pointer-events-none absolute -right-10 top-8 -z-0 h-56 w-56 rounded-[2rem] opacity-50"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 bottom-0 -z-0 size-64 rounded-full bg-leaf-soft"
      />
      <div className="container-page relative">
        <div className="mx-auto max-w-2xl rounded-[2rem] border border-line bg-paper/90 px-6 py-12 shadow-soft sm:px-12 sm:py-14">
          <EmptyState
            icon={icon}
            eyebrow={eyebrow}
            title={title}
            description={description}
            titleAs="h1"
            actions={
              <>
                <Button asChild size="lg">
                  <Link href={primaryAction.href}>{primaryAction.label}</Link>
                </Button>
                {secondaryAction ? (
                  <Button asChild size="lg" variant="secondary">
                    <Link href={secondaryAction.href}>{secondaryAction.label}</Link>
                  </Button>
                ) : null}
              </>
            }
          />
        </div>
      </div>
    </section>
  );
}
