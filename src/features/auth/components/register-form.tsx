"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Clock, UserPlus } from "lucide-react";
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
import { registerRequest } from "@/features/auth/auth-api";
import { AuthCard } from "@/features/auth/components/auth-card";
import { GoogleSignInButton } from "@/features/auth/components/google-sign-in-button";
import { apiErrorMessage } from "@/lib/auth-errors";
import { buildLoginHref, getDashboardPath, getSafeRedirectPath } from "@/lib/routes";
import {
  emailSchema,
  optionalPhotoUrlSchema,
  passwordSchema,
} from "@/lib/validation";
import { useAuth } from "@/providers/auth-provider";

const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Name must be at least 2 characters.")
      .max(80, "Name must be at most 80 characters."),
    email: emailSchema,
    password: passwordSchema,
    confirmPassword: z.string().min(1, "Please confirm your password."),
    role: z.enum(["customer", "manager"]),
    photoUrl: optionalPhotoUrlSchema,
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

type RegisterValues = z.infer<typeof registerSchema>;

const roleOptions = [
  {
    value: "customer",
    label: "I want to shop",
    description: "Order groceries from local stores and track deliveries.",
  },
  {
    value: "manager",
    label: "I manage a store",
    description: "Apply to sell on NityoBazar. Admin approval is required first.",
  },
] as const;

export function RegisterForm() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { setUser } = useAuth();
  const nextPath = getSafeRedirectPath(searchParams.get("next"));
  const [formError, setFormError] = useState<string | null>(null);
  const [pendingApproval, setPendingApproval] = useState<{ name: string; email: string } | null>(
    null,
  );

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
      role: "customer",
      photoUrl: "",
    },
  });

  const selectedRole = watch("role");

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      const result = await registerRequest({
        name: values.name,
        email: values.email,
        password: values.password,
        role: values.role,
        photoUrl: values.photoUrl,
      });

      if (result.requiresApproval) {
        setPendingApproval({ name: result.user.name, email: result.user.email });
        return;
      }

      setUser(result.user);
      toast.success("Welcome to NityoBazar!");
      router.replace(nextPath ?? getDashboardPath(result.user.role));
      router.refresh();
    } catch (error) {
      setFormError(apiErrorMessage(error));
    }
  });

  if (pendingApproval) {
    return (
      <AuthCard
        eyebrow="Application received"
        title="Your store manager account is awaiting approval."
        description="An administrator needs to activate your account before you can sign in and manage a store."
        footer={
          <Link
            href={buildLoginHref()}
            className="rounded-sm font-semibold text-forest underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
          >
            Go to login
          </Link>
        }
      >
        <div className="space-y-4">
          <FormAlert tone="success" title="We saved your application">
            <p>
              {pendingApproval.name} ({pendingApproval.email}) is registered as a store manager.
              You&apos;ll be able to log in once an administrator approves the account.
            </p>
          </FormAlert>
          <div className="flex items-start gap-2.5 rounded-xl border border-line bg-cream/60 px-3.5 py-3 text-sm leading-relaxed text-muted">
            <Clock className="mt-0.5 size-4 shrink-0 text-gold-deep" aria-hidden="true" />
            <p>No password or account details were shared with anyone else.</p>
          </div>
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      eyebrow="Join NityoBazar"
      title="Create your account"
      description="Shoppers can start ordering right away. Store managers are activated after admin approval."
      footer={
        <>
          Already have an account?{" "}
          <Link
            href={buildLoginHref(nextPath)}
            className="rounded-sm font-semibold text-forest underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
          >
            Log in
          </Link>
        </>
      }
    >
      <div className="space-y-4">
        {formError ? <FormAlert tone="error">{formError}</FormAlert> : null}

        <form onSubmit={onSubmit} noValidate className="space-y-4">
          <FormField id="register-name" label="Full name" error={errors.name?.message}>
            <Input
              id="register-name"
              autoComplete="name"
              placeholder="e.g. Ayesha Rahman"
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? "register-name-error" : undefined}
              {...register("name")}
            />
          </FormField>

          <FormField id="register-email" label="Email address" error={errors.email?.message}>
            <Input
              id="register-email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? "register-email-error" : undefined}
              {...register("email")}
            />
          </FormField>

          <FormField
            id="register-password"
            label="Password"
            hint="6+ chars, upper & lowercase"
            error={errors.password?.message}
          >
            <Input
              id="register-password"
              type="password"
              autoComplete="new-password"
              placeholder="Create a password"
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? "register-password-error" : undefined}
              {...register("password")}
            />
          </FormField>

          <FormField
            id="register-confirm-password"
            label="Confirm password"
            error={errors.confirmPassword?.message}
          >
            <Input
              id="register-confirm-password"
              type="password"
              autoComplete="new-password"
              placeholder="Re-enter your password"
              aria-invalid={Boolean(errors.confirmPassword)}
              aria-describedby={
                errors.confirmPassword ? "register-confirm-password-error" : undefined
              }
              {...register("confirmPassword")}
            />
          </FormField>

          <FormField
            id="register-photo-url"
            label="Photo URL"
            optional
            hint="Optional"
            error={errors.photoUrl?.message}
          >
            <Input
              id="register-photo-url"
              type="url"
              inputMode="url"
              autoComplete="photo"
              placeholder="https://example.com/avatar.jpg"
              aria-invalid={Boolean(errors.photoUrl)}
              aria-describedby={errors.photoUrl ? "register-photo-url-error" : undefined}
              {...register("photoUrl")}
            />
          </FormField>

          <fieldset className="space-y-2">
            <legend className="text-sm font-semibold text-forest">Account type</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {roleOptions.map((option) => (
                <label
                  key={option.value}
                  className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-line-strong bg-cream/50 p-3.5 transition-all has-[:checked]:border-forest has-[:checked]:bg-leaf-soft/70 has-[:checked]:shadow-soft has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-gold"
                >
                  <input
                    type="radio"
                    value={option.value}
                    className="mt-0.5 size-4 accent-forest"
                    {...register("role")}
                  />
                  <span className="min-w-0">
                    <span className="block text-sm font-bold text-forest">{option.label}</span>
                    <span className="mt-0.5 block text-xs leading-relaxed text-muted">
                      {option.description}
                    </span>
                  </span>
                </label>
              ))}
            </div>
            {selectedRole === "manager" ? (
              <p className="text-xs leading-relaxed text-muted">
                Manager accounts stay pending until an administrator activates them. You
                won&apos;t be signed in automatically.
              </p>
            ) : null}
          </fieldset>

          <Button type="submit" size="lg" className="h-12 w-full" loading={isSubmitting}>
            {isSubmitting ? null : <UserPlus aria-hidden="true" />}
            Create account
          </Button>
        </form>

        <div className="flex items-center gap-3 py-1" aria-hidden="true">
          <span className="h-px flex-1 bg-line" />
          <span className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">or</span>
          <span className="h-px flex-1 bg-line" />
        </div>

        <GoogleSignInButton
          nextPath={nextPath ?? "/dashboard"}
          disabled={isSubmitting}
          label="Sign up with Google"
        />
      </div>
    </AuthCard>
  );
}
