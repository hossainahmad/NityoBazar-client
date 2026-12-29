"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { MailCheck, Send } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { FormAlert } from "@/components/shared/form-alert";
import { FormField } from "@/components/shared/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { forgotPasswordRequest } from "@/features/auth/auth-api";
import { AuthCard } from "@/features/auth/components/auth-card";
import { apiErrorMessage } from "@/lib/auth-errors";
import { buildLoginHref } from "@/lib/routes";
import { emailSchema } from "@/lib/validation";

const forgotSchema = z.object({ email: emailSchema });
type ForgotValues = z.infer<typeof forgotSchema>;

const loginLinkClass =
  "rounded-sm font-semibold text-forest underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold";

export function ForgotPasswordForm() {
  const [formError, setFormError] = useState<string | null>(null);
  const [sentMessage, setSentMessage] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotValues>({
    resolver: zodResolver(forgotSchema),
    defaultValues: { email: "" },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      const result = await forgotPasswordRequest(values.email);
      setSentMessage(result.message);
    } catch (error) {
      setFormError(apiErrorMessage(error));
    }
  });

  if (sentMessage) {
    return (
      <AuthCard
        eyebrow="Check your inbox"
        title="Password reset instructions sent."
        description="If an account exists for that email address, a single-use reset link is on its way. The link expires in 30 minutes."
        footer={<Link href={buildLoginHref()} className={loginLinkClass}>Back to login</Link>}
      >
        <div className="space-y-4">
          <FormAlert tone="success" title="Request received">
            <p>{sentMessage}</p>
          </FormAlert>
          <div className="flex items-start gap-2.5 rounded-xl border border-line bg-cream/60 px-3.5 py-3 text-sm leading-relaxed text-muted">
            <MailCheck className="mt-0.5 size-4 shrink-0 text-leaf-deep" aria-hidden="true" />
            <p>Didn&apos;t get an email? Check spam or request another link in a few minutes.</p>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="lg"
            className="h-12 w-full"
            onClick={() => setSentMessage(null)}
          >
            Use a different email
          </Button>
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      eyebrow="Forgot password"
      title="Reset your password"
      description="Enter the email address linked to your NityoBazar account and we'll send a single-use reset link."
      footer={
        <>
          Remembered it?{" "}
          <Link href={buildLoginHref()} className={loginLinkClass}>
            Back to login
          </Link>
        </>
      }
    >
      <div className="space-y-4">
        {formError ? <FormAlert tone="error">{formError}</FormAlert> : null}
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          <FormField id="forgot-email" label="Email address" error={errors.email?.message}>
            <Input
              id="forgot-email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? "forgot-email-error" : undefined}
              {...register("email")}
            />
          </FormField>
          <Button type="submit" size="lg" className="h-12 w-full" loading={isSubmitting}>
            {isSubmitting ? null : <Send aria-hidden="true" />}
            Send reset link
          </Button>
        </form>
      </div>
    </AuthCard>
  );
}
