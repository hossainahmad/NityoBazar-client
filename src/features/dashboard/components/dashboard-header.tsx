import type { ReactNode } from "react";

import { DashboardNav } from "@/features/dashboard/components/dashboard-nav";

type DashboardHeaderProps = {
  eyebrow: string;
  title: string;
  description: string;
  actions?: ReactNode;
};

/** Shared page heading and section tabs for customer dashboard screens. */
export function DashboardHeader({
  eyebrow,
  title,
  description,
  actions,
}: DashboardHeaderProps) {
  return (
    <header className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <p className="text-overline uppercase text-gold-deep">{eyebrow}</p>
          <h1 className="mt-2 text-title text-forest">{title}</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted sm:text-base">{description}</p>
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
      <DashboardNav />
    </header>
  );
}
