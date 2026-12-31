import { CircleAlert, CircleCheck, Info, TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export type AlertTone = "error" | "success" | "warning" | "info";

const toneStyles: Record<AlertTone, { box: string; icon: typeof Info }> = {
  error: {
    box: "border-danger/25 bg-danger-soft text-danger",
    icon: CircleAlert,
  },
  success: {
    box: "border-success/25 bg-success-soft text-success",
    icon: CircleCheck,
  },
  warning: {
    box: "border-warning/25 bg-warning-soft text-warning",
    icon: TriangleAlert,
  },
  info: {
    box: "border-forest/15 bg-forest-soft text-forest",
    icon: Info,
  },
};

type FormAlertProps = {
  tone?: AlertTone;
  children: ReactNode;
  className?: string;
  role?: "alert" | "status";
  title?: string;
};

/** Shared inline alert for form errors, successes and checkout notices. */
export function FormAlert({ tone = "error", children, className, role, title }: FormAlertProps) {
  const style = toneStyles[tone];
  const Icon = style.icon;

  return (
    <div
      role={role ?? (tone === "error" ? "alert" : "status")}
      className={cn(
        "flex items-start gap-2.5 rounded-md border px-3.5 py-3 text-sm leading-relaxed",
        style.box,
        className,
      )}
    >
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <div className="min-w-0 space-y-1">
        {title ? <p className="font-bold">{title}</p> : null}
        <div>{children}</div>
      </div>
    </div>
  );
}
