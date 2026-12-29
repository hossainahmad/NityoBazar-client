"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { KeyRound, Link2Off, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { FormAlert } from "@/components/shared/form-alert";
import { FormField } from "@/components/shared/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { resetPasswordRequest } from "@/features/auth/auth-api";
import { AuthCard } from "@/features/auth/components/auth-card";
import { apiErrorMessage, isApiErrorCode } from "@/lib/auth-errors";
import { buildLoginHref, ROUTES } from "@/lib/routes";
import { passwordSchema } from "@/lib/validation";

const resetSchema = z
  .object({
    newPassword: passwordSchema,
    confirmPassword: z.string().min(1, "Please confirm your new password."),
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

type ResetValues = z.infer<typeof resetSchema>;

const linkClass =
  "rounded-sm font-semibold text-forest underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold";

export function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token")?.trim() ?? "";
  const [formError, setFormError] = useState<string | null>(null);
  const [tokenInvalid, setTokenInvalid] = useState(false);
  const [completed, setCompleted] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetValues>({
    resolver: zodResolver(resetSchema),
    defaultValues: { newPassword: "", confirmPassword: "" },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await resetPasswordRequest({ token, newPassword: values.newPassword });
      setCompleted(true);
    } catch (error) {
      if (isApiErrorCode(error, "INVALID_RESET_TOKEN")) {
        setTokenInvalid(true);
      } else {
        setFormError(apiErrorMessage(error));
      }
    }
  });

  if (!token || tokenInvalid) {
    return (
      <AuthCard
        eyebrow="Reset password"
        title="This reset link is invalid or has expired."
        description="Password reset links can only be used once and expire after 30 minutes. Request a fresh link to continue."
        footer={<Link href={buildLoginHref()} className={linkClass}>Back to login</Link>}
      >
        <div className="space-y-4">
          <div className="flex items-start gap-2.5 rounded-xl border border-line bg-cream/60 px-3.5 py-3 text-sm leading-relaxed text-muted">
            <Link2Off className="mt-0.5 size-4 shrink-0 text-gold-deep" aria-hidden="true" />
            <p>
              {tokenInvalid
                ? "We couldn't verify this reset token. It may have already been used or expired."
                : "The link is missing its reset token."}
            </p>
          </div>
          <Button asChild size="lg" className="h-12 w-full">
            <Link href={ROUTES.forgotPassword}>Request a new reset link</Link>
          </Button>
        </div>
      </AuthCard>
    );
  }

  if (completed) {
    return (
      <AuthCard
        eyebrow="Password updated"
        title="Your password has been reset."
        description="All previous sessions were signed out for your security. Sign in with your new password to continue."
        footer={<Link href={buildLoginHref()} className={linkClass}>Back to login</Link>}
      >
        <div className="space-y-4">
          <FormAlert tone="success" title="Ready to sign in">
            Your NityoBazar password was changed successfully.
          </FormAlert>
          <div className="flex items-start gap-2.5 rounded-xl border border-line bg-cream/60 px-3.5 py-3 text-sm leading-relaxed text-muted">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-leaf-deep" aria-hidden="true" />
            <p>For extra safety, every device that was signed in has been signed out.</p>
          </div>
          <Button asChild size="lg" className="h-12 w-full">
            <Link href="/login?notice=password-changed">Log in with your new password</Link>
          </Button>
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      eyebrow="Reset password"
      title="Choose a new password"
      description="Use at least 6 characters with both uppercase and lowercase letters. Resetting signs out every existing session."
      footer={<Link href={buildLoginHref()} className={linkClass}>Back to login</Link>}
    >
      <div className="space-y-4">
        {formError ? <FormAlert tone="error">{formError}</FormAlert> : null}
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          <FormField
            id="reset-password"
            label="New password"
            hint="6+ chars, upper & lowercase"
            error={errors.newPassword?.message}
          >
            <Input
              id="reset-password"
              type="password"
              autoComplete="new-password"
              placeholder="Choose a new password"
              aria-invalid={Boolean(errors.newPassword)}
              aria-describedby={errors.newPassword ? "reset-password-error" : undefined}
              {...register("newPassword")}
            />
          </FormField>
          <FormField
            id="reset-confirm-password"
            label="Confirm new password"
            error={errors.confirmPassword?.message}
          >
            <Input
              id="reset-confirm-password"
              type="password"
              autoComplete="new-password"
              placeholder="Re-enter your new password"
              aria-invalid={Boolean(errors.confirmPassword)}
              aria-describedby={errors.confirmPassword ? "reset-confirm-password-error" : undefined}
              {...register("confirmPassword")}
            />
          </FormField>
          <Button type="submit" size="lg" className="h-12 w-full" loading={isSubmitting}>
            {isSubmitting ? null : <KeyRound aria-hidden="true" />}
            Reset password
          </Button>
        </form>
      </div>
    </AuthCard>
  );
}
