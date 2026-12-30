"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  ExternalLink,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Search,
  Store as StoreIcon,
  Trash2,
  UserRound,
  X,
} from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { EmptyState } from "@/components/shared/empty-state";
import { FormAlert } from "@/components/shared/form-alert";
import { FormField } from "@/components/shared/form-field";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { AdminHeader } from "@/features/admin/components/admin-header";
import { AdminSkeleton } from "@/features/admin/components/admin-skeleton";
import {
  useAdminManagers,
  useAdminStores,
  useCreateAdminStore,
  useDeleteAdminStore,
  useUpdateAdminStore,
} from "@/features/admin/use-admin";
import { ApiError } from "@/lib/api";
import { apiErrorMessage, isApiErrorCode } from "@/lib/auth-errors";
import { formatDate } from "@/lib/format";
import { buildLoginHref, getStorePath, ROUTES } from "@/lib/routes";
import type { AdminStore, AdminStoreInput, AdminStoreManager } from "@/types/admin";
import { phoneSchema } from "@/lib/validation";

const STATUS_OPTIONS = [
  { value: "all", label: "All statuses" },
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
] as const;

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const optionalHttpUrlSchema = z
  .string()
  .trim()
  .max(500, "URL must be at most 500 characters.")
  .refine((value) => {
    if (value === "") return true;
    try {
      const url = new URL(value);
      return url.protocol === "http:" || url.protocol === "https:";
    } catch {
      return false;
    }
  }, "Enter a valid http(s) URL.");

const storeFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Store name must be at least 2 characters.")
    .max(120, "Store name must be at most 120 characters."),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(2, "Slug must be at least 2 characters.")
    .max(120, "Slug must be at most 120 characters.")
    .regex(SLUG_PATTERN, "Use lowercase letters, numbers and single hyphens only."),
  description: z.string().trim().max(1000, "Description must be at most 1000 characters."),
  logoUrl: optionalHttpUrlSchema,
  coverUrl: optionalHttpUrlSchema,
  address: z
    .string()
    .trim()
    .min(5, "Store address must be at least 5 characters.")
    .max(300, "Store address must be at most 300 characters."),
  phone: phoneSchema,
  openingHours: z.string().trim().max(120, "Opening hours must be at most 120 characters."),
  managerId: z.string(),
  isActive: z.boolean(),
});

type StoreFormValues = z.infer<typeof storeFormSchema>;

function valuesFromStore(store: AdminStore | null): StoreFormValues {
  return {
    name: store?.name ?? "",
    slug: store?.slug ?? "",
    description: store?.description ?? "",
    logoUrl: store?.logoUrl ?? "",
    coverUrl: store?.coverUrl ?? "",
    address: store?.address ?? "",
    phone: store?.phone ?? "",
    openingHours: store?.openingHours ?? "",
    managerId: store?.manager?.id ?? "",
    isActive: store?.isActive ?? true,
  };
}

function isAuthFailure(error: unknown): boolean {
  return (
    (error instanceof ApiError && error.status === 401) ||
    isApiErrorCode(error, "UNAUTHENTICATED", "INVALID_ACCESS_TOKEN", "INVALID_REFRESH_TOKEN")
  );
}

function StoresHeader() {
  return (
    <AdminHeader
      title="Stores"
      description="Create and maintain NityoBazar stores, toggle availability and assign active store managers."
    />
  );
}

function StoreFormPanel({
  store,
  managers,
  onClose,
}: {
  store: AdminStore | null;
  managers: AdminStoreManager[];
  onClose: () => void;
}) {
  const createStore = useCreateAdminStore();
  const updateStore = useUpdateAdminStore();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<StoreFormValues>({
    resolver: zodResolver(storeFormSchema),
    defaultValues: valuesFromStore(store),
  });

  const busy = isSubmitting || createStore.isPending || updateStore.isPending;
  const currentManager =
    store?.manager && !managers.some((manager) => manager.id === store.manager?.id)
      ? store.manager
      : null;

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    const payload: AdminStoreInput = {
      name: values.name.trim(),
      slug: values.slug.trim().toLowerCase(),
      description: values.description.trim() === "" ? null : values.description.trim(),
      logoUrl: values.logoUrl.trim() === "" ? null : values.logoUrl.trim(),
      coverUrl: values.coverUrl.trim() === "" ? null : values.coverUrl.trim(),
      address: values.address.trim(),
      phone: values.phone.trim(),
      openingHours: values.openingHours.trim() === "" ? null : values.openingHours.trim(),
      isActive: values.isActive,
      managerId: values.managerId === "" ? null : values.managerId,
    };

    try {
      if (store) {
        await updateStore.mutateAsync({ storeId: store.id, input: payload });
        toast.success(`${payload.name} updated.`);
      } else {
        await createStore.mutateAsync(payload);
        toast.success(`${payload.name} created.`);
      }
      onClose();
    } catch (caught) {
      setFormError(apiErrorMessage(caught, "We couldn't save this store. Please try again."));
    }
  });

  return (
    <section
      aria-labelledby="admin-store-form-heading"
      className="mt-8 rounded-3xl border border-line bg-paper p-5 shadow-soft sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-overline uppercase text-gold-deep">
            {store ? "Edit store" : "New store"}
          </p>
          <h2
            id="admin-store-form-heading"
            className="mt-1 text-xl font-bold tracking-[-0.02em] text-forest"
          >
            {store ? store.name : "Create a store"}
          </h2>
        </div>
        <Button type="button" variant="ghost" size="sm" onClick={onClose} disabled={busy}>
          <X aria-hidden="true" />
          Close
        </Button>
      </div>

      {formError ? (
        <FormAlert tone="error" className="mt-4">
          {formError}
        </FormAlert>
      ) : null}

      <form onSubmit={onSubmit} noValidate className="mt-5 grid gap-4 sm:grid-cols-2">
        <FormField id="admin-store-name" label="Store name" error={errors.name?.message}>
          <Input
            id="admin-store-name"
            {...register("name")}
            aria-invalid={Boolean(errors.name)}
            maxLength={120}
          />
        </FormField>

        <FormField
          id="admin-store-slug"
          label="Slug"
          hint="Lowercase letters, numbers and hyphens"
          error={errors.slug?.message}
        >
          <Input
            id="admin-store-slug"
            {...register("slug")}
            aria-invalid={Boolean(errors.slug)}
            maxLength={120}
          />
        </FormField>

        <FormField
          id="admin-store-description"
          label="Description"
          optional
          error={errors.description?.message}
          className="sm:col-span-2"
        >
          <Textarea
            id="admin-store-description"
            rows={3}
            {...register("description")}
            aria-invalid={Boolean(errors.description)}
            maxLength={1000}
          />
        </FormField>

        <FormField id="admin-store-address" label="Address" error={errors.address?.message}>
          <Input
            id="admin-store-address"
            {...register("address")}
            aria-invalid={Boolean(errors.address)}
            maxLength={300}
          />
        </FormField>

        <FormField id="admin-store-phone" label="Phone" error={errors.phone?.message}>
          <Input
            id="admin-store-phone"
            {...register("phone")}
            aria-invalid={Boolean(errors.phone)}
            maxLength={20}
          />
        </FormField>

        <FormField
          id="admin-store-opening-hours"
          label="Opening hours"
          optional
          error={errors.openingHours?.message}
        >
          <Input
            id="admin-store-opening-hours"
            placeholder="8:00 AM – 10:00 PM"
            {...register("openingHours")}
            aria-invalid={Boolean(errors.openingHours)}
            maxLength={120}
          />
        </FormField>

        <FormField
          id="admin-store-manager"
          label="Assigned manager"
          hint="Only active managers can be assigned"
          error={errors.managerId?.message}
        >
          <Select id="admin-store-manager" {...register("managerId")}>
            <option value="">Unassigned</option>
            {currentManager ? (
              <option value={currentManager.id}>
                {currentManager.name} ({currentManager.email}) — {currentManager.status}
              </option>
            ) : null}
            {managers.map((manager) => (
              <option key={manager.id} value={manager.id}>
                {manager.name} ({manager.email})
              </option>
            ))}
          </Select>
        </FormField>

        <FormField id="admin-store-logo-url" label="Logo URL" optional error={errors.logoUrl?.message}>
          <Input
            id="admin-store-logo-url"
            {...register("logoUrl")}
            aria-invalid={Boolean(errors.logoUrl)}
            maxLength={500}
          />
        </FormField>

        <FormField
          id="admin-store-cover-url"
          label="Cover image URL"
          optional
          error={errors.coverUrl?.message}
        >
          <Input
            id="admin-store-cover-url"
            {...register("coverUrl")}
            aria-invalid={Boolean(errors.coverUrl)}
            maxLength={500}
          />
        </FormField>

        <div className="sm:col-span-2">
          <label className="inline-flex items-center gap-2.5 text-sm font-semibold text-forest">
            <input
              type="checkbox"
              {...register("isActive")}
              className="size-4 rounded border-line-strong accent-forest"
            />
            Active — visible in the public catalogue
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
          <Button type="submit" loading={busy}>
            {store ? <Save aria-hidden="true" /> : <Plus aria-hidden="true" />}
            {store ? "Save changes" : "Create store"}
          </Button>
          <Button type="button" variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
        </div>
      </form>
    </section>
  );
}

export function AdminStoresView() {
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [status, setStatus] = useState<(typeof STATUS_OPTIONS)[number]["value"]>("all");
  const [formTarget, setFormTarget] = useState<{ key: string; store: AdminStore | null } | null>(
    null,
  );
  const [confirmingId, setConfirmingId] = useState<string | null>(null);

  const storesQuery = useAdminStores({
    page,
    limit: 10,
    q: appliedSearch || undefined,
    status,
  });
  const managersQuery = useAdminManagers({ page: 1, limit: 100, status: "active" });
  const deleteStore = useDeleteAdminStore();

  const activeManagers = managersQuery.data?.managers ?? [];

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

  function openCreateForm() {
    setConfirmingId(null);
    setFormTarget({ key: `new-${Date.now()}`, store: null });
  }

  function openEditForm(store: AdminStore) {
    setConfirmingId(null);
    setFormTarget({ key: store.id, store });
  }

  async function handleDelete(store: AdminStore) {
    try {
      await deleteStore.mutateAsync(store.id);
      setConfirmingId(null);
      toast.success(`${store.name} deleted.`);
    } catch (error) {
      toast.error(apiErrorMessage(error, "We couldn't delete this store. Please try again."));
    }
  }

  if (storesQuery.isPending) {
    return (
      <div className="container-page py-10 sm:py-14">
        <StoresHeader />
        <div className="mt-8">
          <AdminSkeleton />
        </div>
      </div>
    );
  }

  if (storesQuery.isError) {
    const error = storesQuery.error;

    if (isAuthFailure(error)) {
      return (
        <div className="container-page py-10 sm:py-14">
          <StoresHeader />
          <div className="mt-8 rounded-3xl border border-line bg-paper px-6 py-10 text-center shadow-soft">
            <h2 className="text-heading text-forest">Please sign in to your admin workspace.</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Your session has expired. Sign in again to manage stores.
            </p>
            <Button asChild className="mt-5">
              <Link href={buildLoginHref(ROUTES.adminStores)}>Log in</Link>
            </Button>
          </div>
        </div>
      );
    }

    return (
      <div className="container-page py-10 sm:py-14">
        <StoresHeader />
        <div className="mt-8 rounded-3xl border border-line bg-paper px-6 py-10 text-center shadow-soft">
          <h2 className="text-heading text-forest">We couldn&apos;t load stores.</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            {apiErrorMessage(error, "The admin service is temporarily unavailable.")}
          </p>
          <Button
            type="button"
            variant="secondary"
            className="mt-5"
            onClick={() => void storesQuery.refetch()}
          >
            <RefreshCw aria-hidden="true" />
            Try again
          </Button>
        </div>
      </div>
    );
  }

  const { stores, meta } = storesQuery.data;
  const hasFilters = appliedSearch !== "" || status !== "all";
  const deletingId = deleteStore.isPending ? deleteStore.variables : null;

  return (
    <div className="container-page py-10 sm:py-14">
      <AdminHeader
        title="Stores"
        description="Create and maintain NityoBazar stores, toggle availability and assign active store managers."
        actions={
          <Button type="button" size="sm" onClick={openCreateForm}>
            <Plus aria-hidden="true" />
            New store
          </Button>
        }
      />

      {formTarget ? (
        <StoreFormPanel
          key={formTarget.key}
          store={formTarget.store}
          managers={activeManagers}
          onClose={() => setFormTarget(null)}
        />
      ) : null}

      <section aria-labelledby="admin-stores-heading" className="mt-8 space-y-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <p className="text-overline uppercase text-gold-deep">Marketplace</p>
            <h2
              id="admin-stores-heading"
              className="mt-1 text-xl font-bold tracking-[-0.02em] text-forest"
            >
              Stores
            </h2>
          </div>
          <p role="status" className="text-sm text-muted">
            {meta.total} {meta.total === 1 ? "store" : "stores"} found
          </p>
        </div>

        <form
          onSubmit={handleSearch}
          className="grid gap-4 rounded-2xl border border-line bg-paper p-5 shadow-soft sm:grid-cols-[minmax(0,1fr)_14rem_auto] sm:items-end"
        >
          <div className="space-y-1.5">
            <label htmlFor="admin-store-search" className="text-sm font-semibold text-forest">
              Search stores
            </label>
            <Input
              id="admin-store-search"
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Name, slug or address"
              maxLength={100}
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="admin-store-status" className="text-sm font-semibold text-forest">
              Store status
            </label>
            <Select
              id="admin-store-status"
              value={status}
              onChange={(event) =>
                handleStatusFilter(event.target.value as (typeof STATUS_OPTIONS)[number]["value"])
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

        {stores.length === 0 ? (
          <div className="rounded-3xl border border-line bg-paper px-6 py-10 shadow-soft sm:px-10">
            <EmptyState
              icon={StoreIcon}
              eyebrow={hasFilters ? "No matches" : "No stores"}
              title={hasFilters ? "No stores match these filters." : "No stores yet."}
              description={
                hasFilters
                  ? "Try a different search term or store status."
                  : "Create the first store so managers can start listing products."
              }
              actions={
                hasFilters ? (
                  <Button type="button" variant="secondary" onClick={clearFilters}>
                    Clear filters
                  </Button>
                ) : (
                  <Button type="button" onClick={openCreateForm}>
                    <Plus aria-hidden="true" />
                    New store
                  </Button>
                )
              }
            />
          </div>
        ) : (
          <ul className="space-y-3">
            {stores.map((store) => {
              const isDeleting = deletingId === store.id;
              const isConfirming = confirmingId === store.id;
              return (
                <li
                  key={store.id}
                  className="rounded-2xl border border-line bg-paper p-4 shadow-soft sm:p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-bold text-forest">{store.name}</p>
                        <Badge variant={store.isActive ? "success" : "muted"}>
                          {store.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </div>
                      <p className="mt-0.5 text-xs text-muted">/{store.slug}</p>
                      <p className="mt-2 text-sm leading-relaxed text-muted">
                        {store.address} · {store.phone}
                        {store.openingHours ? ` · ${store.openingHours}` : ""}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
                        <span className="inline-flex items-center gap-1.5">
                          <UserRound className="size-3.5 shrink-0" aria-hidden="true" />
                          {store.manager
                            ? `${store.manager.name} (${store.manager.email})`
                            : "Unassigned manager"}
                        </span>
                        <span>
                          {store.activeProductCount}/{store.productCount} active products
                        </span>
                        <span>{store.orderCount} orders</span>
                        <span>Created {formatDate(store.createdAt)}</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                      {store.isActive ? (
                        <Button asChild size="sm" variant="ghost">
                          <Link href={getStorePath(store.slug)}>
                            View page
                            <ExternalLink aria-hidden="true" />
                          </Link>
                        </Button>
                      ) : null}
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={() => openEditForm(store)}
                        aria-label={`Edit ${store.name}`}
                      >
                        <Pencil aria-hidden="true" />
                        Edit
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        disabled={isDeleting}
                        onClick={() => setConfirmingId(store.id)}
                        aria-label={`Delete ${store.name}`}
                      >
                        <Trash2 aria-hidden="true" />
                        Delete
                      </Button>
                    </div>
                  </div>

                  {isConfirming ? (
                    <div
                      role="group"
                      aria-label={`Confirm deletion for ${store.name}`}
                      className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger/25 bg-danger-soft px-3.5 py-3 text-sm text-danger"
                    >
                      <p className="min-w-0 flex-1 leading-relaxed">
                        Delete <span className="font-bold">{store.name}</span>? Stores with products
                        or orders cannot be deleted.
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="destructive"
                          loading={isDeleting}
                          onClick={() => void handleDelete(store)}
                        >
                          Confirm delete
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="secondary"
                          disabled={isDeleting}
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
            aria-label="Store pages"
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
      </section>
    </div>
  );
}
