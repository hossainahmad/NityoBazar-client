"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { KeyRound, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { FormAlert } from "@/components/shared/form-alert";
import { FormField } from "@/components/shared/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useChangePassword } from "@/features/profile/use-profile";
import { apiErrorMessage, isApiErrorCode } from "@/lib/auth-errors";
import { ROUTES } from "@/lib/routes";
import { passwordSchema } from "@/lib/validation";
import { useAuth } from "@/providers/auth-provider";
import type { UserProfile } from "@/types/profile";

const passwordFormSchema = z
  .object({
    currentPassword: z
      .string()
      .min(1, "Current password is required.")
      .max(200, "Password is too long."),
    newPassword: passwordSchema,
    confirmPassword: z.string().min(1, "Please confirm your new password."),
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

type PasswordFormValues = z.infer<typeof passwordFormSchema>;

/** Password change: signs out every session and returns to login with a notice. */
export function PasswordChangeForm({ profile }: { profile: UserProfile }) {
  const router = useRouter();
  const { signOut } = useAuth();
  const changePassword = useChangePassword();
  const [formError, setFormError] = useState<string | null>(null);
  const [notSet, setNotSet] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<PasswordFormValues>({
    resolver: zodResolver(passwordFormSchema),
    defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
  });

  const isGoogleAccount = profile.provider === "google" || notSet;

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await changePassword.mutateAsync({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      toast.success("Password changed. Please sign in again.");
      await signOut();
      router.replace(`${ROUTES.login}?notice=password-changed`);
      router.refresh();
    } catch (caught) {
      if (isApiErrorCode(caught, "PASSWORD_NOT_SET")) {
        setNotSet(true);
        setFormError(null);
        toast.error(apiErrorMessage(caught));
        return;
      }
      setFormError(apiErrorMessage(caught));
    }
  });

  return (
    <section
      aria-labelledby="profile-password-heading"
      className="rounded-2xl border border-line bg-paper p-5 shadow-soft sm:p-6"
    >
      <h2
        id="profile-password-heading"
        className="flex items-center gap-2 text-lg font-bold tracking-[-0.02em] text-forest"
      >
        <KeyRound className="size-5 text-leaf-deep" aria-hidden="true" />
        Password
      </h2>
      <p className="mt-1 text-sm leading-relaxed text-muted">
        Choose a strong password with at least 6 characters, including uppercase and lowercase
        letters.
      </p>

      {isGoogleAccount ? (
        <FormAlert tone="info" className="mt-4" title="Google sign-in account">
          {profile.provider === "google"
            ? "You sign in with Google. Your NityoBazar account doesn't have a separate password to change — manage your sign-in with Google instead."
            : "This account signs in with Google and doesn't have a password to change."}
        </FormAlert>
      ) : (
        <>
          {formError ? (
            <FormAlert tone="error" className="mt-4">
              {formError}
            </FormAlert>
          ) : null}

          <form onSubmit={onSubmit} noValidate className="mt-5 space-y-4">
            <FormField
              id="profile-current-password"
              label="Current password"
              error={errors.currentPassword?.message}
            >
              <Input
                id="profile-current-password"
                type="password"
                autoComplete="current-password"
                placeholder="Enter your current password"
                aria-invalid={Boolean(errors.currentPassword)}
                aria-describedby={
                  errors.currentPassword ? "profile-current-password-error" : undefined
                }
                {...register("currentPassword")}
              />
            </FormField>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                id="profile-new-password"
                label="New password"
                hint="6+ chars, upper & lowercase"
                error={errors.newPassword?.message}
              >
                <Input
                  id="profile-new-password"
                  type="password"
                  autoComplete="new-password"
                  placeholder="New password"
                  aria-invalid={Boolean(errors.newPassword)}
                  aria-describedby={errors.newPassword ? "profile-new-password-error" : undefined}
                  {...register("newPassword")}
                />
              </FormField>

              <FormField
                id="profile-confirm-password"
                label="Confirm new password"
                error={errors.confirmPassword?.message}
              >
                <Input
                  id="profile-confirm-password"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Re-enter new password"
                  aria-invalid={Boolean(errors.confirmPassword)}
                  aria-describedby={
                    errors.confirmPassword ? "profile-confirm-password-error" : undefined
                  }
                  {...register("confirmPassword")}
                />
              </FormField>
            </div>

            <p className="flex items-start gap-2 rounded-xl bg-cream/70 px-3 py-2.5 text-xs leading-relaxed text-muted">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-leaf-deep" aria-hidden="true" />
              <span>
                Changing your password signs you out on every device, including this one. You&apos;ll
                sign in again with the new password.
              </span>
            </p>

            <Button
              type="submit"
              variant="secondary"
              loading={isSubmitting || changePassword.isPending}
            >
              {isSubmitting || changePassword.isPending ? null : <KeyRound aria-hidden="true" />}
              Change password
            </Button>
          </form>
        </>
      )}
    </section>
  );
}
