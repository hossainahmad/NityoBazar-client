"use client";

import { RefreshCw, ShieldCheck } from "lucide-react";
import Link from "next/link";

import { FormAlert } from "@/components/shared/form-alert";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ManagerHeader } from "@/features/manager/components/manager-header";
import { PasswordChangeForm } from "@/features/profile/components/password-change-form";
import { ProfileDetailsForm } from "@/features/profile/components/profile-details-form";
import { ProfileSkeleton } from "@/features/profile/components/profile-skeleton";
import { useProfileQuery } from "@/features/profile/use-profile";
import { ApiError } from "@/lib/api";
import { apiErrorMessage, isApiErrorCode } from "@/lib/auth-errors";
import { formatDate } from "@/lib/format";
import { buildLoginHref, ROUTES } from "@/lib/routes";
import type { UserProfile } from "@/types/profile";

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "NB";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0]}${parts[parts.length - 1]![0]}`.toUpperCase();
}

function isAuthFailure(error: unknown): boolean {
  return (
    (error instanceof ApiError && error.status === 401) ||
    isApiErrorCode(error, "UNAUTHENTICATED", "INVALID_ACCESS_TOKEN", "INVALID_REFRESH_TOKEN")
  );
}

function ManagerSummaryCard({ profile }: { profile: UserProfile }) {
  const providerLabel = profile.provider === "google" ? "Google sign-in" : "Email & password";
  const isGoogleAccount = profile.provider === "google";

  return (
    <aside className="space-y-4 rounded-2xl border border-line bg-paper p-5 shadow-soft sm:p-6 lg:sticky lg:top-24">
      <div className="flex flex-col items-center text-center">
        <Avatar className="size-20 rounded-2xl">
          {profile.photoUrl ? <AvatarImage src={profile.photoUrl} alt="" /> : null}
          <AvatarFallback className="rounded-2xl text-xl">{initials(profile.name)}</AvatarFallback>
        </Avatar>
        <p className="mt-4 break-words text-lg font-bold tracking-[-0.02em] text-forest">
          {profile.name}
        </p>
        <p className="mt-0.5 break-all text-sm text-muted">{profile.email}</p>
        <div className="mt-3 flex flex-wrap justify-center gap-2">
          <Badge variant="default">Store manager</Badge>
          <Badge variant="outline">{providerLabel}</Badge>
        </div>
      </div>

      <dl className="space-y-2 border-t border-line pt-4 text-sm">
        <div className="flex items-center justify-between gap-3">
          <dt className="text-muted">Phone</dt>
          <dd className="text-right font-semibold text-forest">{profile.phone ?? "Not added"}</dd>
        </div>
        <div className="flex items-center justify-between gap-3">
          <dt className="text-muted">Member since</dt>
          <dd className="text-right font-semibold text-forest">{formatDate(profile.createdAt)}</dd>
        </div>
      </dl>

      {isGoogleAccount ? (
        <FormAlert tone="info" className="text-xs">
          You sign in with Google. Your NityoBazar profile details can still be updated here;
          password changes are managed through your Google account.
        </FormAlert>
      ) : null}

      <FormAlert tone="info" className="text-xs">
        Store assignments, roles and your sign-in email are managed by NityoBazar administrators.
        Shopping features like saved addresses belong to customer accounts only.
      </FormAlert>
    </aside>
  );
}

export function ManagerProfileView() {
  const profileQuery = useProfileQuery();

  if (profileQuery.isPending) return <ProfileSkeleton />;

  if (profileQuery.isError) {
    const error = profileQuery.error;
    const authFailure = isAuthFailure(error);

    return (
      <div className="container-page py-10 sm:py-14">
        <div className="mx-auto max-w-xl rounded-3xl border border-line bg-paper px-6 py-10 text-center shadow-soft">
          {authFailure ? (
            <>
              <h1 className="text-heading text-forest">Please sign in to manage your profile.</h1>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                Your session has expired. Sign in again to update your manager details.
              </p>
              <Button asChild className="mt-5">
                <Link href={buildLoginHref(ROUTES.managerProfile)}>Log in</Link>
              </Button>
            </>
          ) : (
            <>
              <h1 className="text-heading text-forest">We couldn&apos;t load your profile.</h1>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                {apiErrorMessage(error, "The profile service is temporarily unavailable.")}
              </p>
              <Button
                type="button"
                variant="secondary"
                className="mt-5"
                onClick={() => void profileQuery.refetch()}
              >
                <RefreshCw aria-hidden="true" />
                Try again
              </Button>
            </>
          )}
        </div>
      </div>
    );
  }

  const profile = profileQuery.data;

  return (
    <div className="container-page py-10 sm:py-14">
      <ManagerHeader
        eyebrow="Manager workspace"
        title="Manager profile"
        description="Manage your manager account details, profile photo and password. Store and role assignments stay with administrators."
      />

      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-6">
          <ProfileDetailsForm profile={profile} />
          <PasswordChangeForm profile={profile} />
        </div>

        <div className="space-y-3">
          <ManagerSummaryCard profile={profile} />
          <p className="flex items-start gap-2 px-1 text-xs leading-relaxed text-muted">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-leaf-deep" aria-hidden="true" />
            <span>
              NityoBazar never shows your password. Password changes sign out every device for your
              security.
            </span>
          </p>
        </div>
      </div>
    </div>
  );
}
