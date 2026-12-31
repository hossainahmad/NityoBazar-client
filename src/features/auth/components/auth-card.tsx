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
      <div className="rounded-[1.75rem] border border-line bg-paper p-6 shadow-lift sm:p-8">
        {eyebrow ? (
          <p className="inline-flex items-center gap-2 rounded-full bg-leaf-soft px-3 py-1.5 text-overline uppercase text-leaf-deep">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-leaf" />
            {eyebrow}
          </p>
        ) : null}
        <h1 id={id ?? "auth-card-title"} className="mt-4 text-title text-forest">
          {title}
        </h1>
        {description ? (
          <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">{description}</p>
        ) : null}
        <div className="mt-7">{children}</div>
      </div>
      {footer ? (
        <div className="mt-6 rounded-2xl border border-line bg-paper/70 px-4 py-3 text-center text-sm leading-relaxed text-muted shadow-soft">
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
      <div className="space-y-4 rounded-[1.75rem] border border-line bg-paper p-6 shadow-lift sm:p-8">
        <Skeleton className="h-6 w-28 rounded-full" />
        <Skeleton className="h-9 w-3/4 rounded-xl" />
        <Skeleton className="h-4 w-full rounded-full" />
        <Skeleton className="h-4 w-5/6 rounded-full" />
        <div className="space-y-2 pt-3">
          <Skeleton className="h-4 w-16 rounded-full" />
          <Skeleton className="h-11 w-full rounded-xl" />
        </div>
        <div className="space-y-2">
          <Skeleton className="h-4 w-20 rounded-full" />
          <Skeleton className="h-11 w-full rounded-xl" />
        </div>
        <Skeleton className="mt-2 h-11 w-full rounded-full" />
      </div>
    </div>
  );
}
