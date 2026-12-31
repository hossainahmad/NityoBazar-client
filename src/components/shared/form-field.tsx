import type { ReactNode } from "react";

import { Label } from "@/components/ui/label";

type FormFieldProps = {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  optional?: boolean;
  children: ReactNode;
  className?: string;
};

/**
 * Accessible form field wrapper: visible label, optional hint, and an inline
 * error message linked through `aria-describedby` by the caller's input.
 */
export function FormField({
  id,
  label,
  error,
  hint,
  optional = false,
  children,
  className,
}: FormFieldProps) {
  return (
    <div className={className ? `space-y-1.5 ${className}` : "space-y-1.5"}>
      <div className="flex items-baseline justify-between gap-2">
        <Label
          htmlFor={id}
          className="text-[0.6875rem] font-bold uppercase tracking-[0.12em] text-forest"
        >
          {label}
          {optional ? <span className="ml-1 text-[0.625rem] font-medium normal-case tracking-normal text-muted">(optional)</span> : null}
        </Label>
        {hint ? <span className="text-xs text-muted">{hint}</span> : null}
      </div>
      {children}
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-xs font-medium text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
