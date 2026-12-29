"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { LogIn } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { FormAlert } from "@/components/shared/form-alert";
import { FormField } from "@/components/shared/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { loginRequest } from "@/features/auth/auth-api";
import { AuthCard } from "@/features/auth/components/auth-card";
import { GoogleSignInButton } from "@/features/auth/components/google-sign-in-button";
import { apiErrorMessage, oauthErrorMessage } from "@/lib/auth-errors";
import { emailSchema } from "@/lib/validation";
import { buildRegisterHref, getDashboardPath, getSafeRedirectPath } from "@/lib/routes";
import { useAuth } from "@/providers/auth-provider";

const loginSchema = z.object({
  email: emailSchema,
  password: z
    .string()
    .min(1, "Password is required.")
    .max(200, "Password is too long."),
});

type LoginValues = z.infer<typeof loginSchema>;

const NOTICE_MESSAGES: Record<string, string> = {
  "password-changed": "Password updated. Sign in with your new password.",
};

export function LoginForm() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { setUser } = useAuth();
  const nextPath = getSafeRedirectPath(searchParams.get("next"));
  const oauthError = oauthErrorMessage(searchParams.get("error"));
  const noticeCode = searchParams.get("notice");
  const notice = noticeCode ? NOTICE_MESSAGES[noticeCode] ?? null : null;
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      const user = await loginRequest(values);
      setUser(user);
      toast.success(`Welcome back, ${user.name.split(" ")[0]}!`);
      router.replace(nextPath ?? getDashboardPath(user.role));
      router.refresh();
    } catch (error) {
      setFormError(apiErrorMessage(error));
    }
  });

  return (
    <AuthCard
      eyebrow="Welcome back"
      title="Log in to NityoBazar"
      description="Sign in to fill your basket, check out faster and follow every delivery."
      footer={
        <>
          New to NityoBazar?{" "}
          <Link
            href={buildRegisterHref(nextPath)}
            className="rounded-sm font-semibold text-forest underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
          >
            Create an account
          </Link>
        </>
      }
    >
      <div className="space-y-4">
        {oauthError ? <FormAlert tone="error">{oauthError}</FormAlert> : null}
        {notice ? <FormAlert tone="success">{notice}</FormAlert> : null}
        {formError ? <FormAlert tone="error">{formError}</FormAlert> : null}

        <form onSubmit={onSubmit} noValidate className="space-y-4">
          <FormField id="login-email" label="Email address" error={errors.email?.message}>
            <Input
              id="login-email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? "login-email-error" : undefined}
              {...register("email")}
            />
          </FormField>

          <FormField id="login-password" label="Password" error={errors.password?.message}>
            <Input
              id="login-password"
              type="password"
              autoComplete="current-password"
              placeholder="Enter your password"
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? "login-password-error" : undefined}
              {...register("password")}
            />
          </FormField>

          <div className="flex justify-end">
            <Link
              href="/forgot-password"
              className="rounded-sm text-sm font-semibold text-forest underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
            >
              Forgot password?
            </Link>
          </div>

          <Button type="submit" size="lg" className="h-12 w-full" loading={isSubmitting}>
            {isSubmitting ? null : <LogIn aria-hidden="true" />}
            Log in
          </Button>
        </form>

        <div className="flex items-center gap-3 py-1" aria-hidden="true">
          <span className="h-px flex-1 bg-line" />
          <span className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">or</span>
          <span className="h-px flex-1 bg-line" />
        </div>

        <GoogleSignInButton nextPath={nextPath} disabled={isSubmitting} />
      </div>
    </AuthCard>
  );
}
