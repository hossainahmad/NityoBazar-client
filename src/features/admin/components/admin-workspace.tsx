"use client";

import {
  Check,
  RefreshCw,
  Search,
  ShieldCheck,
  UserRoundX,
  UsersRound,
  X,
} from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { EmptyState } from "@/components/shared/empty-state";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { AdminSkeleton } from "@/features/admin/components/admin-skeleton";
import { useAdminManagers, useUpdateAdminManagerStatus } from "@/features/admin/use-admin";
import { ApiError } from "@/lib/api";
import { apiErrorMessage, isApiErrorCode } from "@/lib/auth-errors";
import { formatDate } from "@/lib/format";
import { buildLoginHref, ROUTES } from "@/lib/routes";
import type { AdminManager } from "@/types/admin";

const STATUS_OPTIONS = [
  { value: "all", label: "All statuses" },
  { value: "pending", label: "Pending approval" },
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
] as const;

const STATUS_LABELS: Record<AdminManager["status"], string> = {
  active: "Active",
  pending: "Pending approval",
  inactive: "Inactive",
};

const STATUS_BADGE_VARIANT: Record<
  AdminManager["status"],
  "success" | "warning" | "muted"
> = {
  active: "success",
  pending: "warning",
  inactive: "muted",
};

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

function AdminHeader() {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-2xl">
        <p className="text-overline uppercase text-gold-deep">Admin workspace</p>
        <h1 className="mt-2 text-title text-forest">Manager approvals &amp; access</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted sm:text-base">
          Review store manager applications, approve accounts so they can sign in, and
          deactivate access when needed.
        </p>
      </div>
      <Button asChild size="sm" variant="secondary">
        <Link href={ROUTES.profile}>
          <ShieldCheck aria-hidden="true" />
          My profile
        </Link>
      </Button>
    </header>
  );
}

export function AdminWorkspaceView() {
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [status, setStatus] = useState<(typeof STATUS_OPTIONS)[number]["value"]>("all");
  const [confirmingId, setConfirmingId] = useState<string | null>(null);

  const managersQuery = useAdminManagers({
    page,
    limit: 10,
    q: appliedSearch || undefined,
    status,
  });
  const updateStatus = useUpdateAdminManagerStatus();

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAppliedSearch(searchInput.trim());
    setPage(1);
  }

  function handleStatusFilter(value: (typeof STATUS_OPTIONS)[number]["value"]) {
    setStatus(value);
    setPage(1);
    setConfirmingId(null);
  }

  function clearFilters() {
    setSearchInput("");
    setAppliedSearch("");
    setStatus("all");
    setPage(1);
    setConfirmingId(null);
  }

  async function changeManagerStatus(manager: AdminManager, nextStatus: "active" | "inactive") {
    try {
      await updateStatus.mutateAsync({ managerId: manager.id, status: nextStatus });
      setConfirmingId(null);
      toast.success(
        nextStatus === "active"
          ? `${manager.name} can now sign in.`
          : `${manager.name} has been deactivated.`,
      );
    } catch (error) {
      toast.error(
        apiErrorMessage(error, "We couldn't update this manager account. Please try again."),
      );
    }
  }

  if (managersQuery.isPending) {
    return (
      <div className="container-page py-10 sm:py-14">
        <AdminHeader />
        <div className="mt-8">
          <AdminSkeleton />
        </div>
      </div>
    );
  }

  if (managersQuery.isError) {
    const error = managersQuery.error;

    if (isAuthFailure(error)) {
      return (
        <div className="container-page py-10 sm:py-14">
          <AdminHeader />
          <div className="mt-8 rounded-3xl border border-line bg-paper px-6 py-10 text-center shadow-soft">
            <h2 className="text-heading text-forest">Please sign in to your admin workspace.</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Your session has expired. Sign in again to manage manager accounts.
            </p>
            <Button asChild className="mt-5">
              <Link href={buildLoginHref(ROUTES.admin)}>Log in</Link>
            </Button>
          </div>
        </div>
      );
    }

    return (
      <div className="container-page py-10 sm:py-14">
        <AdminHeader />
        <div className="mt-8 rounded-3xl border border-line bg-paper px-6 py-10 text-center shadow-soft">
          <h2 className="text-heading text-forest">We couldn&apos;t load manager accounts.</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            {apiErrorMessage(error, "The admin service is temporarily unavailable.")}
          </p>
          <Button
            type="button"
            variant="secondary"
            className="mt-5"
            onClick={() => void managersQuery.refetch()}
          >
            <RefreshCw aria-hidden="true" />
            Try again
          </Button>
        </div>
      </div>
    );
  }

  const { managers, meta } = managersQuery.data;
  const hasFilters = appliedSearch !== "" || status !== "all";
  const updatingManagerId = updateStatus.isPending ? updateStatus.variables?.managerId : null;

  return (
    <div className="container-page py-10 sm:py-14">
      <AdminHeader />

      <section aria-labelledby="manager-accounts-heading" className="mt-8 space-y-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <p className="text-overline uppercase text-gold-deep">Accounts</p>
            <h2
              id="manager-accounts-heading"
              className="mt-1 text-xl font-bold tracking-[-0.02em] text-forest"
            >
              Store manager accounts
            </h2>
          </div>
          <p role="status" className="text-sm text-muted">
            {meta.total} {meta.total === 1 ? "manager" : "managers"} found
          </p>
        </div>

        <form
          onSubmit={handleSearch}
          className="grid gap-4 rounded-2xl border border-line bg-paper p-5 shadow-soft sm:grid-cols-[minmax(0,1fr)_14rem_auto] sm:items-end"
        >
          <div className="space-y-1.5">
            <label htmlFor="admin-manager-search" className="text-sm font-semibold text-forest">
              Search managers
            </label>
            <Input
              id="admin-manager-search"
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Name or email"
              maxLength={100}
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="admin-manager-status" className="text-sm font-semibold text-forest">
              Account status
            </label>
            <Select
              id="admin-manager-status"
              value={status}
              onChange={(event) =>
                handleStatusFilter(
                  event.target.value as (typeof STATUS_OPTIONS)[number]["value"],
                )
              }
            >
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button type="submit">
              <Search aria-hidden="true" />
              Search
            </Button>
            {hasFilters ? (
              <Button type="button" variant="ghost" onClick={clearFilters}>
                Clear filters
              </Button>
            ) : null}
          </div>
        </form>

        {managers.length === 0 ? (
          <div className="rounded-3xl border border-line bg-paper px-6 py-10 shadow-soft sm:px-10">
            <EmptyState
              icon={UsersRound}
              eyebrow={hasFilters ? "No matches" : "No manager accounts"}
              title={
                hasFilters
                  ? "No managers match these filters."
                  : "No store manager accounts yet."
              }
              description={
                hasFilters
                  ? "Try a different name, email or account status."
                  : "Manager applications will appear here as soon as someone registers as a store manager."
              }
              actions={
                hasFilters ? (
                  <Button type="button" variant="secondary" onClick={clearFilters}>
                    Clear filters
                  </Button>
                ) : undefined
              }
            />
          </div>
        ) : (
          <ul className="space-y-3">
            {managers.map((manager) => {
              const isUpdating = updatingManagerId === manager.id;
              const isConfirming = confirmingId === manager.id;
              return (
                <li
                  key={manager.id}
                  className="rounded-2xl border border-line bg-paper p-4 shadow-soft sm:p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex min-w-0 items-start gap-3.5">
                      <Avatar className="size-11 rounded-xl">
                        {manager.photoUrl ? <AvatarImage src={manager.photoUrl} alt="" /> : null}
                        <AvatarFallback className="rounded-xl">
                          {initials(manager.name)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-bold text-forest">{manager.name}</p>
                          <Badge variant={STATUS_BADGE_VARIANT[manager.status]}>
                            {STATUS_LABELS[manager.status]}
                          </Badge>
                        </div>
                        <p className="mt-0.5 break-all text-sm text-muted">{manager.email}</p>
                        <p className="mt-1 text-xs text-muted">
                          Applied {formatDate(manager.createdAt)} ·{" "}
                          {manager.provider === "google" ? "Google sign-in" : "Email & password"}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                      {manager.status === "pending" ? (
                        <Button
                          type="button"
                          size="sm"
                          loading={isUpdating}
                          onClick={() => void changeManagerStatus(manager, "active")}
                          aria-label={`Approve ${manager.name}`}
                        >
                          <Check aria-hidden="true" />
                          Approve
                        </Button>
                      ) : null}

                      {manager.status === "inactive" ? (
                        <Button
                          type="button"
                          size="sm"
                          loading={isUpdating}
                          onClick={() => void changeManagerStatus(manager, "active")}
                          aria-label={`Reactivate ${manager.name}`}
                        >
                          <Check aria-hidden="true" />
                          Reactivate
                        </Button>
                      ) : null}

                      {manager.status === "active" ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="secondary"
                          disabled={isUpdating}
                          onClick={() => setConfirmingId(manager.id)}
                          aria-label={`Deactivate ${manager.name}`}
                        >
                          <UserRoundX aria-hidden="true" />
                          Deactivate
                        </Button>
                      ) : null}
                    </div>
                  </div>

                  {isConfirming ? (
                    <div
                      role="group"
                      aria-label={`Confirm deactivation for ${manager.name}`}
                      className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger/25 bg-danger-soft px-3.5 py-3 text-sm text-danger"
                    >
                      <p className="min-w-0 flex-1 leading-relaxed">
                        Deactivate <span className="font-bold">{manager.name}</span>? They will be
                        signed out immediately and won&apos;t be able to sign back in.
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="destructive"
                          loading={isUpdating}
                          onClick={() => void changeManagerStatus(manager, "inactive")}
                        >
                          Confirm deactivate
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="secondary"
                          disabled={isUpdating}
                          onClick={() => setConfirmingId(null)}
                        >
                          <X aria-hidden="true" />
                          Cancel
                        </Button>
                      </div>
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}

        {meta.totalPages > 1 ? (
          <nav
            aria-label="Manager account pages"
            className="flex flex-wrap items-center justify-between gap-3 pt-1"
          >
            <p className="text-sm text-muted">
              Page {meta.page} of {meta.totalPages}
            </p>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="secondary"
                disabled={meta.page <= 1}
                onClick={() => {
                  setConfirmingId(null);
                  setPage((current) => Math.max(1, current - 1));
                }}
              >
                Previous
              </Button>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                disabled={meta.page >= meta.totalPages}
                onClick={() => {
                  setConfirmingId(null);
                  setPage((current) => Math.min(meta.totalPages, current + 1));
                }}
              >
                Next
              </Button>
            </div>
          </nav>
        ) : null}

        <p className="text-xs leading-relaxed text-muted">
          Approving a manager lets them sign in. Store assignment is managed separately and is not
          available from this workspace yet.
        </p>
      </section>
    </div>
  );
}
