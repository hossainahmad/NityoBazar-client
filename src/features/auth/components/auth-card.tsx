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

/** Focused card used by every authentication screen. */
export function AuthCard({ eyebrow, title, description, children, footer, id }: AuthCardProps) {
  return (
    <section className="w-full max-w-md px-5 sm:px-0" aria-labelledby={id ?? "auth-card-title"}>
      <div className="rounded-3xl border border-line bg-paper p-6 shadow-lift sm:p-8">
        {eyebrow ? (
          <p className="text-overline uppercase text-gold-deep">{eyebrow}</p>
        ) : null}
        <h1 id={id ?? "auth-card-title"} className="mt-2 text-title text-forest">
          {title}
        </h1>
        {description ? (
          <p className="mt-2.5 text-sm leading-relaxed text-muted">{description}</p>
        ) : null}
        <div className="mt-6">{children}</div>
      </div>
      {footer ? (
        <div className="mt-5 text-center text-sm leading-relaxed text-muted">{footer}</div>
      ) : null}
    </section>
  );
}

/** Suspense fallback while client forms resolve search params. */
export function AuthFormSkeleton() {
  return (
    <div className="w-full max-w-md px-5 sm:px-0">
      <div className="space-y-4 rounded-3xl border border-line bg-paper p-6 shadow-lift sm:p-8">
        <Skeleton className="h-3 w-24 rounded-full" />
        <Skeleton className="h-8 w-3/4" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
        <div className="space-y-2 pt-3">
          <Skeleton className="h-4 w-16" />
          <Skeleton className="h-11 w-full rounded-xl" />
        </div>
        <div className="space-y-2">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-11 w-full rounded-xl" />
        </div>
        <Skeleton className="h-11 w-full rounded-xl" />
      </div>
    </div>
  );
}
