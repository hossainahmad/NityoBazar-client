"use client";

import { useState } from "react";

import { FormAlert } from "@/components/shared/form-alert";
import { Button } from "@/components/ui/button";
import { checkGoogleAuthConfigured, startGoogleAuth } from "@/features/auth/auth-api";
import { apiErrorMessage } from "@/lib/auth-errors";

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.86c2.26-2.08 3.58-5.15 3.58-8.64Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.94-2.9l-3.86-3c-1.07.72-2.45 1.15-4.08 1.15-3.13 0-5.78-2.11-6.73-4.96H1.29v3.1A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29a7.2 7.2 0 0 1 0-4.58v-3.1H1.29a12 12 0 0 0 0 10.78l3.98-3.1Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.61l3.98 3.1C6.22 6.86 8.87 4.75 12 4.75Z"
      />
    </svg>
  );
}

type GoogleSignInButtonProps = {
  nextPath?: string | null;
  disabled?: boolean;
  label?: string;
};

/**
 * Google OAuth entry point. The tab only navigates after probing that the
 * server has OAuth credentials configured; otherwise the explicit
 * not-configured message is shown without leaving the page.
 */
export function GoogleSignInButton({
  nextPath,
  disabled = false,
  label = "Continue with Google",
}: GoogleSignInButtonProps) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleClick() {
    setPending(true);
    setError(null);
    try {
      await checkGoogleAuthConfigured(nextPath);
      startGoogleAuth(nextPath);
    } catch (caught) {
      setError(apiErrorMessage(caught));
      setPending(false);
    }
  }

  return (
    <div className="space-y-3">
      <Button
        type="button"
        variant="secondary"
        size="lg"
        className="h-12 w-full"
        loading={pending}
        disabled={disabled}
        onClick={handleClick}
      >
        {pending ? null : <GoogleIcon />}
        {label}
      </Button>
      {error ? <FormAlert tone="warning">{error}</FormAlert> : null}
    </div>
  );
}
