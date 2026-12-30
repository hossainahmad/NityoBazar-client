"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Pencil, Plus, RefreshCw, Save, Tags, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { EmptyState } from "@/components/shared/empty-state";
import { FormAlert } from "@/components/shared/form-alert";
import { FormField } from "@/components/shared/form-field";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { AdminHeader } from "@/features/admin/components/admin-header";
import { AdminSkeleton } from "@/features/admin/components/admin-skeleton";
import {
  useAdminCategories,
  useCreateAdminCategory,
  useDeleteAdminCategory,
  useUpdateAdminCategory,
} from "@/features/admin/use-admin";
import { ApiError } from "@/lib/api";
import { apiErrorMessage, isApiErrorCode } from "@/lib/auth-errors";
import { buildLoginHref, ROUTES } from "@/lib/routes";
import type { AdminCategory, AdminCategoryInput } from "@/types/admin";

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

const categoryFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Category name must be at least 2 characters.")
    .max(80, "Category name must be at most 80 characters."),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(2, "Slug must be at least 2 characters.")
    .max(80, "Slug must be at most 80 characters.")
    .regex(SLUG_PATTERN, "Use lowercase letters, numbers and single hyphens only."),
  description: z.string().trim().max(500, "Description must be at most 500 characters."),
  imageUrl: optionalHttpUrlSchema,
  icon: z.string().trim().max(50, "Icon must be at most 50 characters."),
  sortOrder: z
    .string()
    .trim()
    .regex(/^\d+$/, "Sort order must be a whole number of 0 or more.")
    .refine((value) => Number(value) <= 100_000, "Sort order is too large."),
  isActive: z.boolean(),
});

type CategoryFormValues = z.infer<typeof categoryFormSchema>;

function valuesFromCategory(category: AdminCategory | null): CategoryFormValues {
  return {
    name: category?.name ?? "",
    slug: category?.slug ?? "",
    description: category?.description ?? "",
    imageUrl: category?.imageUrl ?? "",
    icon: category?.icon ?? "",
    sortOrder: String(category?.sortOrder ?? 0),
    isActive: category?.isActive ?? true,
  };
}

function isAuthFailure(error: unknown): boolean {
  return (
    (error instanceof ApiError && error.status === 401) ||
    isApiErrorCode(error, "UNAUTHENTICATED", "INVALID_ACCESS_TOKEN", "INVALID_REFRESH_TOKEN")
  );
}

function CategoriesHeader() {
  return (
    <AdminHeader
      title="Categories"
      description="Organise the marketplace taxonomy customers use to browse products."
    />
  );
}

function CategoryFormPanel({
  category,
  onClose,
}: {
  category: AdminCategory | null;
  onClose: () => void;
}) {
  const createCategory = useCreateAdminCategory();
  const updateCategory = useUpdateAdminCategory();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CategoryFormValues>({
    resolver: zodResolver(categoryFormSchema),
    defaultValues: valuesFromCategory(category),
  });

  const busy = isSubmitting || createCategory.isPending || updateCategory.isPending;

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    const payload: AdminCategoryInput = {
      name: values.name.trim(),
      slug: values.slug.trim().toLowerCase(),
      description: values.description.trim() === "" ? null : values.description.trim(),
      imageUrl: values.imageUrl.trim() === "" ? null : values.imageUrl.trim(),
      icon: values.icon.trim() === "" ? null : values.icon.trim(),
      sortOrder: Number(values.sortOrder),
      isActive: values.isActive,
    };

    try {
      if (category) {
        await updateCategory.mutateAsync({ categoryId: category.id, input: payload });
        toast.success(`${payload.name} updated.`);
      } else {
        await createCategory.mutateAsync(payload);
        toast.success(`${payload.name} created.`);
      }
      onClose();
    } catch (caught) {
      setFormError(apiErrorMessage(caught, "We couldn't save this category. Please try again."));
    }
  });

  return (
    <section
      aria-labelledby="admin-category-form-heading"
      className="mt-8 rounded-3xl border border-line bg-paper p-5 shadow-soft sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-overline uppercase text-gold-deep">
            {category ? "Edit category" : "New category"}
          </p>
          <h2
            id="admin-category-form-heading"
            className="mt-1 text-xl font-bold tracking-[-0.02em] text-forest"
          >
            {category ? category.name : "Create a category"}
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
        <FormField id="admin-category-name" label="Category name" error={errors.name?.message}>
          <Input
            id="admin-category-name"
            {...register("name")}
            aria-invalid={Boolean(errors.name)}
            maxLength={80}
          />
        </FormField>

        <FormField
          id="admin-category-slug"
          label="Slug"
          hint="Lowercase letters, numbers and hyphens"
          error={errors.slug?.message}
        >
          <Input
            id="admin-category-slug"
            {...register("slug")}
            aria-invalid={Boolean(errors.slug)}
            maxLength={80}
          />
        </FormField>

        <FormField
          id="admin-category-description"
          label="Description"
          optional
          error={errors.description?.message}
          className="sm:col-span-2"
        >
          <Textarea
            id="admin-category-description"
            rows={2}
            {...register("description")}
            aria-invalid={Boolean(errors.description)}
            maxLength={500}
          />
        </FormField>

        <FormField
          id="admin-category-icon"
          label="Icon key"
          optional
          hint="e.g. carrot, milk"
          error={errors.icon?.message}
        >
          <Input
            id="admin-category-icon"
            {...register("icon")}
            aria-invalid={Boolean(errors.icon)}
            maxLength={50}
          />
        </FormField>

        <FormField
          id="admin-category-sort-order"
          label="Sort order"
          hint="Lower numbers appear first"
          error={errors.sortOrder?.message}
        >
          <Input
            id="admin-category-sort-order"
            type="number"
            min={0}
            max={100000}
            {...register("sortOrder")}
            aria-invalid={Boolean(errors.sortOrder)}
          />
        </FormField>

        <FormField
          id="admin-category-image-url"
          label="Image URL"
          optional
          error={errors.imageUrl?.message}
          className="sm:col-span-2"
        >
          <Input
            id="admin-category-image-url"
            {...register("imageUrl")}
            aria-invalid={Boolean(errors.imageUrl)}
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
            Active — visible to customers in the catalogue
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
          <Button type="submit" loading={busy}>
            {category ? <Save aria-hidden="true" /> : <Plus aria-hidden="true" />}
            {category ? "Save changes" : "Create category"}
          </Button>
          <Button type="button" variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
        </div>
      </form>
    </section>
  );
}

export function AdminCategoriesView() {
  const categoriesQuery = useAdminCategories();
  const deleteCategory = useDeleteAdminCategory();
  const [formTarget, setFormTarget] = useState<{
    key: string;
    category: AdminCategory | null;
  } | null>(null);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);

  function openCreateForm() {
    setConfirmingId(null);
    setFormTarget({ key: `new-${Date.now()}`, category: null });
  }

  function openEditForm(category: AdminCategory) {
    setConfirmingId(null);
    setFormTarget({ key: category.id, category });
  }

  async function handleDelete(category: AdminCategory) {
    try {
      await deleteCategory.mutateAsync(category.id);
      setConfirmingId(null);
      toast.success(`${category.name} deleted.`);
    } catch (error) {
      toast.error(
        apiErrorMessage(error, "We couldn't delete this category. Please try again."),
      );
    }
  }

  if (categoriesQuery.isPending) {
    return (
      <div className="container-page py-10 sm:py-14">
        <CategoriesHeader />
        <div className="mt-8">
          <AdminSkeleton />
        </div>
      </div>
    );
  }

  if (categoriesQuery.isError) {
    const error = categoriesQuery.error;

    if (isAuthFailure(error)) {
      return (
        <div className="container-page py-10 sm:py-14">
          <CategoriesHeader />
          <div className="mt-8 rounded-3xl border border-line bg-paper px-6 py-10 text-center shadow-soft">
            <h2 className="text-heading text-forest">Please sign in to your admin workspace.</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Your session has expired. Sign in again to manage categories.
            </p>
            <Button asChild className="mt-5">
              <Link href={buildLoginHref(ROUTES.adminCategories)}>Log in</Link>
            </Button>
          </div>
        </div>
      );
    }

    return (
      <div className="container-page py-10 sm:py-14">
        <CategoriesHeader />
        <div className="mt-8 rounded-3xl border border-line bg-paper px-6 py-10 text-center shadow-soft">
          <h2 className="text-heading text-forest">We couldn&apos;t load categories.</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            {apiErrorMessage(error, "The admin service is temporarily unavailable.")}
          </p>
          <Button
            type="button"
            variant="secondary"
            className="mt-5"
            onClick={() => void categoriesQuery.refetch()}
          >
            <RefreshCw aria-hidden="true" />
            Try again
          </Button>
        </div>
      </div>
    );
  }

  const categories = categoriesQuery.data;
  const deletingId = deleteCategory.isPending ? deleteCategory.variables : null;

  return (
    <div className="container-page py-10 sm:py-14">
      <AdminHeader
        title="Categories"
        description="Organise the marketplace taxonomy customers use to browse products."
        actions={
          <Button type="button" size="sm" onClick={openCreateForm}>
            <Plus aria-hidden="true" />
            New category
          </Button>
        }
      />

      {formTarget ? (
        <CategoryFormPanel
          key={formTarget.key}
          category={formTarget.category}
          onClose={() => setFormTarget(null)}
        />
      ) : null}

      <section aria-labelledby="admin-categories-heading" className="mt-8 space-y-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <p className="text-overline uppercase text-gold-deep">Marketplace</p>
            <h2
              id="admin-categories-heading"
              className="mt-1 text-xl font-bold tracking-[-0.02em] text-forest"
            >
              Product categories
            </h2>
          </div>
          <p role="status" className="text-sm text-muted">
            {categories.length} {categories.length === 1 ? "category" : "categories"} found
          </p>
        </div>

        {categories.length === 0 ? (
          <div className="rounded-3xl border border-line bg-paper px-6 py-10 shadow-soft sm:px-10">
            <EmptyState
              icon={Tags}
              eyebrow="No categories"
              title="No categories yet."
              description="Create the first category so managers can list products."
              actions={
                <Button type="button" onClick={openCreateForm}>
                  <Plus aria-hidden="true" />
                  New category
                </Button>
              }
            />
          </div>
        ) : (
          <ul className="space-y-3">
            {categories.map((category) => {
              const isDeleting = deletingId === category.id;
              const isConfirming = confirmingId === category.id;
              return (
                <li
                  key={category.id}
                  className="rounded-2xl border border-line bg-paper p-4 shadow-soft sm:p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-bold text-forest">{category.name}</p>
                        <Badge variant={category.isActive ? "success" : "muted"}>
                          {category.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </div>
                      <p className="mt-0.5 text-xs text-muted">
                        /{category.slug}
                        {category.icon ? ` · icon: ${category.icon}` : ""} · sort order{" "}
                        {category.sortOrder}
                      </p>
                      {category.description ? (
                        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
                          {category.description}
                        </p>
                      ) : null}
                      <p className="mt-2 text-xs text-muted">
                        {category.productCount}{" "}
                        {category.productCount === 1 ? "product" : "products"}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={() => openEditForm(category)}
                        aria-label={`Edit ${category.name}`}
                      >
                        <Pencil aria-hidden="true" />
                        Edit
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        disabled={isDeleting}
                        onClick={() => setConfirmingId(category.id)}
                        aria-label={`Delete ${category.name}`}
                      >
                        <Trash2 aria-hidden="true" />
                        Delete
                      </Button>
                    </div>
                  </div>

                  {isConfirming ? (
                    <div
                      role="group"
                      aria-label={`Confirm deletion for ${category.name}`}
                      className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger/25 bg-danger-soft px-3.5 py-3 text-sm text-danger"
                    >
                      <p className="min-w-0 flex-1 leading-relaxed">
                        Delete <span className="font-bold">{category.name}</span>? Categories with
                        products cannot be deleted.
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="destructive"
                          loading={isDeleting}
                          onClick={() => void handleDelete(category)}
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
      </section>
    </div>
  );
}
