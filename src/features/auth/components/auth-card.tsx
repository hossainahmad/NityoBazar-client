import type { ReactNode } from "react";

import { Skeleton } from "@/components/ui/skeleton";

type AuthCardProps = {
  eyebrow?: string;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  id?: string;
};

/** Focused paper panel used by every authentication screen. */
export function AuthCard({ eyebrow, title, description, children, footer, id }: AuthCardProps) {
  return (
    <section className="w-full max-w-[27rem] px-5 sm:px-0" aria-labelledby={id ?? "auth-card-title"}>
      <div className="border border-forest/15 border-t-2 border-t-forest bg-paper p-6 sm:p-8">
        {eyebrow ? (
          <p className="text-overline uppercase text-gold-deep">{eyebrow}</p>
        ) : null}
        <h1 id={id ?? "auth-card-title"} className="mt-3 text-title text-forest">
          {title}
        </h1>
        {description ? (
          <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">{description}</p>
        ) : null}
        <div className="mt-7 border-t border-line pt-6">{children}</div>
      </div>
      {footer ? (
        <div className="mt-6 border-l-2 border-gold pl-4 text-sm leading-relaxed text-muted">
          {footer}
        </div>
      ) : null}
    </section>
  );
}

/** Suspense fallback while client forms resolve search params. */
export function AuthFormSkeleton() {
  return (
    <div className="w-full max-w-[27rem] px-5 sm:px-0">
      <div className="space-y-4 border border-forest/15 border-t-2 border-t-forest bg-paper p-6 sm:p-8">
        <Skeleton className="h-3 w-24 rounded-sm" />
        <Skeleton className="h-9 w-3/4 rounded-sm" />
        <Skeleton className="h-4 w-full rounded-sm" />
        <Skeleton className="h-4 w-5/6 rounded-sm" />
        <div className="space-y-2 border-t border-line pt-6">
          <Skeleton className="h-4 w-16 rounded-sm" />
          <Skeleton className="h-11 w-full rounded-md" />
        </div>
        <div className="space-y-2">
          <Skeleton className="h-4 w-20 rounded-sm" />
          <Skeleton className="h-11 w-full rounded-md" />
        </div>
        <Skeleton className="mt-2 h-11 w-full rounded-md" />
      </div>
    </div>
  );
}
