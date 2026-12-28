"use client";

import { RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { Button, type ButtonProps } from "@/components/ui/button";

type RetryButtonProps = {
  label?: string;
  variant?: ButtonProps["variant"];
  size?: ButtonProps["size"];
  className?: string;
};

/**
 * Re-runs the current server component tree (including suspended data
 * sections) after a network/API failure.
 */
export function RetryButton({
  label = "Try again",
  variant = "secondary",
  size = "default",
  className,
}: RetryButtonProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      className={className}
      loading={pending}
      onClick={() => startTransition(() => router.refresh())}
    >
      {pending ? null : <RefreshCw aria-hidden="true" />}
      {label}
    </Button>
  );
}
