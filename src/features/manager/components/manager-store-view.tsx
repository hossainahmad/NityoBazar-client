"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  ImageOff,
  Package,
  PackagePlus,
  RefreshCw,
  Save,
  Search,
  Store as StoreIcon,
} from "lucide-react";
import Image from "next/image";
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
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { ManagerHeader } from "@/features/manager/components/manager-header";
import { ManagerSkeleton } from "@/features/manager/components/manager-skeleton";
import { PRODUCT_SORT_LABELS, PRODUCT_STATUS_LABELS } from "@/features/manager/status";
import {
  useDeleteManagerProduct,
  useManagerProducts,
  useManagerStore,
  useUpdateManagerInventory,
  useUpdateManagerStore,
} from "@/features/manager/use-manager";
import { ApiError } from "@/lib/api";
import { apiErrorMessage, isApiErrorCode } from "@/lib/auth-errors";
import { formatBDT } from "@/lib/format";
import {
  buildLoginHref,
  getManagerProductEditPath,
  getStorePath,
  ROUTES,
} from "@/lib/routes";
import { phoneSchema } from "@/lib/validation";
import {
  MANAGER_PRODUCT_SORTS,
  MANAGER_PRODUCT_STATUSES,
  type ManagerProduct,
  type ManagerProductSort,
  type ManagerProductStatus,
  type ManagerStore,
} from "@/types/manager";

const PAGE_SIZE = 12;

const optionalStoreUrlSchema = z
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

const storeDetailsSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Store name must be at least 2 characters.")
    .max(120, "Store name must be at most 120 characters."),
  description: z.string().trim().max(1000, "Description must be at most 1000 characters."),
  logoUrl: optionalStoreUrlSchema,
  coverUrl: optionalStoreUrlSchema,
  address: z
    .string()
    .trim()
    .min(5, "Store address must be at least 5 characters.")
    .max(300, "Store address must be at most 300 characters."),
  phone: phoneSchema,
  openingHours: z.string().trim().max(120, "Opening hours must be at most 120 characters."),
});

type StoreDetailsValues = z.infer<typeof storeDetailsSchema>;

function valuesFromStore(store: ManagerStore): StoreDetailsValues {
  return {
    name: store.name,
    description: store.description ?? "",
    logoUrl: store.logoUrl ?? "",
    coverUrl: store.coverUrl ?? "",
    address: store.address,
    phone: store.phone,
    openingHours: store.openingHours ?? "",
  };
}

function isAuthFailure(error: unknown): boolean {
  return (
    (error instanceof ApiError && error.status === 401) ||
    isApiErrorCode(error, "UNAUTHENTICATED", "INVALID_ACCESS_TOKEN", "INVALID_REFRESH_TOKEN")
  );
}

function isStoreMissing(error: unknown): boolean {
  return isApiErrorCode(error, "MANAGER_STORE_NOT_FOUND");
}

function StoreHeader() {
  return (
    <ManagerHeader
      eyebrow="Manager workspace"
      title="My store"
      description="Keep your store details accurate, manage products and refresh inventory levels."
      actions={
        <Button asChild size="sm">
          <Link href={ROUTES.managerProductNew}>
            <PackagePlus aria-hidden="true" />
            Add product
          </Link>
        </Button>
      }
    />
  );
}

/* -------------------------------------------------------------------------- */
/* Store details                                                              */
/* -------------------------------------------------------------------------- */

function StoreDetailsForm({ store }: { store: ManagerStore }) {
  const updateStore = useUpdateManagerStore();
  const [formError, setFormError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<StoreDetailsValues>({
    resolver: zodResolver(storeDetailsSchema),
    defaultValues: valuesFromStore(store),
  });

  const busy = isSubmitting || updateStore.isPending;

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    setSaved(false);
    try {
      const updated = await updateStore.mutateAsync({
        name: values.name.trim(),
        description: values.description.trim() === "" ? null : values.description.trim(),
        logoUrl: values.logoUrl.trim() === "" ? null : values.logoUrl.trim(),
        coverUrl: values.coverUrl.trim() === "" ? null : values.coverUrl.trim(),
        address: values.address.trim(),
        phone: values.phone.trim(),
        openingHours:
          values.openingHours.trim() === "" ? null : values.openingHours.trim(),
      });
      reset(valuesFromStore(updated));
      setSaved(true);
      toast.success("Store details updated.");
    } catch (caught) {
      setFormError(apiErrorMessage(caught));
    }
  });

  return (
    <section
      aria-labelledby="store-details-heading"
      className="rounded-2xl border border-line bg-paper p-5 shadow-soft sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2
            id="store-details-heading"
            className="flex items-center gap-2 text-lg font-bold tracking-[-0.02em] text-forest"
          >
            <StoreIcon className="size-5 text-leaf-deep" aria-hidden="true" />
            Store details
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-muted">
            Name, address, phone and opening hours are shown on your public store page.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={store.isActive ? "success" : "muted"}>
            {store.isActive ? "Active" : "Inactive"}
          </Badge>
          <Button asChild variant="ghost" size="sm">
            <Link href={getStorePath(store.slug)}>
              View public page
              <ExternalLink aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
        <div className="rounded-xl border border-line bg-cream/50 px-3 py-2.5">
          <dt className="text-xs text-muted">Products</dt>
          <dd className="mt-0.5 text-lg font-extrabold text-forest">{store.productCount}</dd>
        </div>
        <div className="rounded-xl border border-line bg-cream/50 px-3 py-2.5">
          <dt className="text-xs text-muted">Active</dt>
          <dd className="mt-0.5 text-lg font-extrabold text-forest">
            {store.activeProductCount}
          </dd>
        </div>
        <div className="rounded-xl border border-line bg-cream/50 px-3 py-2.5">
          <dt className="text-xs text-muted">Low stock</dt>
          <dd className="mt-0.5 text-lg font-extrabold text-forest">{store.lowStockCount}</dd>
        </div>
        <div className="rounded-xl border border-line bg-cream/50 px-3 py-2.5">
          <dt className="text-xs text-muted">Out of stock</dt>
          <dd className="mt-0.5 text-lg font-extrabold text-forest">{store.outOfStockCount}</dd>
        </div>
      </dl>

      {formError ? (
        <FormAlert tone="error" className="mt-4">
          {formError}
        </FormAlert>
      ) : null}
      {saved ? (
        <FormAlert tone="success" className="mt-4">
          Store details updated.
        </FormAlert>
      ) : null}

      <form onSubmit={onSubmit} noValidate className="mt-5 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField id="store-name" label="Store name" error={errors.name?.message}>
            <Input
              id="store-name"
              autoComplete="organization"
              placeholder="e.g. Shonali Bazar"
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? "store-name-error" : undefined}
              {...register("name")}
            />
          </FormField>

          <FormField id="store-phone" label="Store phone" error={errors.phone?.message}>
            <Input
              id="store-phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="+880 17XX-XXXXXX"
              aria-invalid={Boolean(errors.phone)}
              aria-describedby={errors.phone ? "store-phone-error" : undefined}
              {...register("phone")}
            />
          </FormField>
        </div>

        <FormField id="store-address" label="Store address" error={errors.address?.message}>
          <Input
            id="store-address"
            autoComplete="street-address"
            placeholder="Shop 12, Road 5, Dhanmondi, Dhaka"
            aria-invalid={Boolean(errors.address)}
            aria-describedby={errors.address ? "store-address-error" : undefined}
            {...register("address")}
          />
        </FormField>

        <FormField
          id="store-opening-hours"
          label="Opening hours"
          optional
          hint="e.g. 8:00 AM – 10:00 PM daily"
          error={errors.openingHours?.message}
        >
          <Input
            id="store-opening-hours"
            placeholder="8:00 AM – 10:00 PM daily"
            aria-invalid={Boolean(errors.openingHours)}
            aria-describedby={errors.openingHours ? "store-opening-hours-error" : undefined}
            {...register("openingHours")}
          />
        </FormField>

        <FormField
          id="store-description"
          label="Description"
          optional
          error={errors.description?.message}
        >
          <Textarea
            id="store-description"
            rows={4}
            placeholder="Tell customers what makes your store special."
            aria-invalid={Boolean(errors.description)}
            aria-describedby={errors.description ? "store-description-error" : undefined}
            {...register("description")}
          />
        </FormField>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            id="store-logo-url"
            label="Logo URL"
            optional
            hint="http(s) image link"
            error={errors.logoUrl?.message}
          >
            <Input
              id="store-logo-url"
              type="url"
              inputMode="url"
              placeholder="https://example.com/logo.jpg"
              aria-invalid={Boolean(errors.logoUrl)}
              aria-describedby={errors.logoUrl ? "store-logo-url-error" : undefined}
              {...register("logoUrl")}
            />
          </FormField>

          <FormField
            id="store-cover-url"
            label="Cover image URL"
            optional
            hint="http(s) image link"
            error={errors.coverUrl?.message}
          >
            <Input
              id="store-cover-url"
              type="url"
              inputMode="url"
              placeholder="https://example.com/cover.jpg"
              aria-invalid={Boolean(errors.coverUrl)}
              aria-describedby={errors.coverUrl ? "store-cover-url-error" : undefined}
              {...register("coverUrl")}
            />
          </FormField>
        </div>

        <p className="rounded-xl bg-cream/70 px-3 py-2.5 text-xs leading-relaxed text-muted">
          The store slug ({store.slug}) and active status are managed by NityoBazar administrators.
        </p>

        <Button type="submit" loading={busy}>
          {busy ? null : <Save aria-hidden="true" />}
          Save store details
        </Button>
      </form>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* Products                                                                   */
/* -------------------------------------------------------------------------- */

function parseInteger(raw: string): number | null {
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const parsed = Number(trimmed);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

function InventoryEditor({ product }: { product: ManagerProduct }) {
  const updateInventory = useUpdateManagerInventory();
  const [stock, setStock] = useState(String(product.stock));
  const [threshold, setThreshold] = useState(String(product.lowStockThreshold));
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const nextStock = parseInteger(stock);
    const nextThreshold = parseInteger(threshold);

    if (nextStock === null || nextStock > 1_000_000) {
      setError("Stock must be a whole number between 0 and 1,000,000.");
      return;
    }
    if (nextThreshold === null || nextThreshold > 100_000) {
      setError("Low-stock threshold must be a whole number between 0 and 100,000.");
      return;
    }

    try {
      await updateInventory.mutateAsync({
        productId: product.id,
        input: { stock: nextStock, lowStockThreshold: nextThreshold },
      });
      toast.success(`Inventory updated for ${product.name}.`);
    } catch (caught) {
      setError(apiErrorMessage(caught));
    }
  }

  return (
    <form
      onSubmit={(event) => void handleSubmit(event)}
      noValidate
      className="mt-4 rounded-xl border border-line bg-cream/45 p-3"
    >
      <p className="text-xs font-bold uppercase tracking-wide text-muted">Inventory</p>
      <div className="mt-2 flex flex-wrap items-end gap-3">
        <div className="w-24 space-y-1">
          <label
            htmlFor={`inventory-stock-${product.id}`}
            className="block text-xs font-semibold text-forest"
          >
            Stock
          </label>
          <Input
            id={`inventory-stock-${product.id}`}
            aria-label={`Stock for ${product.name}`}
            inputMode="numeric"
            className="h-9"
            value={stock}
            onChange={(event) => setStock(event.target.value)}
          />
        </div>
        <div className="w-32 space-y-1">
          <label
            htmlFor={`inventory-threshold-${product.id}`}
            className="block text-xs font-semibold text-forest"
          >
            Low-stock at
          </label>
          <Input
            id={`inventory-threshold-${product.id}`}
            aria-label={`Low-stock threshold for ${product.name}`}
            inputMode="numeric"
            className="h-9"
            value={threshold}
            onChange={(event) => setThreshold(event.target.value)}
          />
        </div>
        <Button type="submit" size="sm" variant="secondary" loading={updateInventory.isPending}>
          Save stock
        </Button>
      </div>
      {error ? (
        <FormAlert tone="error" className="mt-2 text-xs">
          {error}
        </FormAlert>
      ) : null}
    </form>
  );
}

function ProductCard({
  product,
  confirming,
  onAskDelete,
  onCancelDelete,
}: {
  product: ManagerProduct;
  confirming: boolean;
  onAskDelete: () => void;
  onCancelDelete: () => void;
}) {
  const deleteProduct = useDeleteManagerProduct();
  const [deleteError, setDeleteError] = useState<string | null>(null);

  async function handleDelete() {
    setDeleteError(null);
    try {
      await deleteProduct.mutateAsync(product.id);
      toast.success("Product deleted.");
      onCancelDelete();
    } catch (caught) {
      setDeleteError(apiErrorMessage(caught));
    }
  }

  const cover = product.images[0];

  return (
    <article
      aria-label={product.name}
      className="rounded-2xl border border-line bg-paper p-4 shadow-soft sm:p-5"
    >
      <div className="flex flex-wrap items-start gap-4">
        <div className="relative size-16 shrink-0 overflow-hidden rounded-xl border border-line bg-cream-deep sm:size-18">
          {cover ? (
            <Image
              src={cover}
              alt=""
              width={72}
              height={72}
              unoptimized
              className="size-full object-cover"
            />
          ) : (
            <div className="flex size-full items-center justify-center text-forest/35">
              <ImageOff className="size-6" aria-hidden="true" />
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="break-words text-base font-bold tracking-[-0.015em] text-forest">
              {product.name}
            </h3>
            {!product.isActive ? <Badge variant="muted">Inactive</Badge> : null}
            {product.isActive && product.stock <= 0 ? (
              <Badge variant="danger">Out of stock</Badge>
            ) : product.lowStock ? (
              <Badge variant="warning">Low stock</Badge>
            ) : (
              <Badge variant="success">In stock</Badge>
            )}
          </div>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            {product.category.name} · {product.unit}
          </p>
          <p className="mt-1.5 flex flex-wrap items-baseline gap-2 text-sm">
            <span className="font-extrabold text-forest">{formatBDT(product.effectivePrice)}</span>
            {product.discountedPrice !== null &&
            product.discountedPrice < product.regularPrice ? (
              <>
                <del className="text-xs text-muted">{formatBDT(product.regularPrice)}</del>
                <Badge variant="gold">-{product.discountPercent}%</Badge>
              </>
            ) : null}
          </p>
          <p className="mt-1 text-xs text-muted">
            Stock {product.stock} · Low-stock alert at {product.lowStockThreshold}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button asChild size="sm" variant="secondary">
            <Link
              href={getManagerProductEditPath(product.id)}
              aria-label={`Edit ${product.name}`}
            >
              Edit
            </Link>
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="text-danger hover:bg-danger-soft"
            aria-label={`Delete ${product.name}`}
            disabled={confirming}
            onClick={onAskDelete}
          >
            Delete
          </Button>
        </div>
      </div>

      <InventoryEditor
        key={`${product.stock}:${product.lowStockThreshold}`}
        product={product}
      />

      {confirming ? (
        <div
          role="group"
          aria-label={`Confirm delete ${product.name}`}
          className="mt-3 rounded-xl border border-danger/25 bg-danger-soft/50 p-3"
        >
          <p className="text-sm font-bold text-forest">Delete {product.name}?</p>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            This removes the product from customer carts and the catalogue. Past orders keep their
            item snapshots.
          </p>
          {deleteError ? (
            <FormAlert tone="error" className="mt-2 text-xs">
              {deleteError}
            </FormAlert>
          ) : null}
          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              variant="destructive"
              loading={deleteProduct.isPending}
              onClick={() => void handleDelete()}
            >
              Yes, delete product
            </Button>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              disabled={deleteProduct.isPending}
              onClick={() => {
                setDeleteError(null);
                onCancelDelete();
              }}
            >
              Keep product
            </Button>
          </div>
        </div>
      ) : null}
    </article>
  );
}

function ProductListSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading products">
      {[0, 1, 2].map((row) => (
        <div key={row} className="rounded-2xl border border-line bg-paper p-5 shadow-soft">
          <div className="flex items-start gap-4">
            <Skeleton className="size-16 shrink-0 rounded-xl" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-5 w-48 max-w-full" />
              <Skeleton className="h-3 w-32" />
              <Skeleton className="h-4 w-24" />
            </div>
            <Skeleton className="h-9 w-20 rounded-xl" />
          </div>
          <Skeleton className="mt-4 h-20 w-full rounded-xl" />
        </div>
      ))}
    </div>
  );
}

function ProductsSection() {
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<ManagerProductStatus>("all");
  const [sort, setSort] = useState<ManagerProductSort>("newest");
  const [confirmingId, setConfirmingId] = useState<string | null>(null);

  const productsQuery = useManagerProducts({
    page,
    limit: PAGE_SIZE,
    q: q.trim() === "" ? undefined : q.trim(),
    status,
    sort,
  });

  const hasFilters = q.trim() !== "" || status !== "all" || sort !== "newest";

  function clearFilters() {
    setSearchInput("");
    setQ("");
    setStatus("all");
    setSort("newest");
    setPage(1);
    setConfirmingId(null);
  }

  function applySearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setQ(searchInput);
    setPage(1);
    setConfirmingId(null);
  }

  return (
    <section aria-labelledby="store-products-heading" className="mt-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2
            id="store-products-heading"
            className="flex items-center gap-2 text-xl font-bold tracking-[-0.02em] text-forest"
          >
            <Package className="size-5 text-leaf-deep" aria-hidden="true" />
            Products
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-muted">
            Search, filter, refresh stock or edit product details. Stock changes are saved
            separately from product details.
          </p>
        </div>
        <Button asChild size="sm" variant="secondary">
          <Link href={ROUTES.managerProductNew}>
            <PackagePlus aria-hidden="true" />
            Add product
          </Link>
        </Button>
      </div>

      <form
        onSubmit={applySearch}
        aria-label="Product filters"
        className="mt-4 grid gap-3 rounded-2xl border border-line bg-paper p-4 shadow-soft sm:grid-cols-[minmax(0,1fr)_11rem_12rem_auto] sm:items-end"
      >
        <div className="space-y-1.5">
          <label htmlFor="manager-product-search" className="block text-sm font-semibold text-forest">
            Search products
          </label>
          <Input
            id="manager-product-search"
            type="search"
            placeholder="Name or description"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="manager-product-status" className="block text-sm font-semibold text-forest">
            Status
          </label>
          <Select
            id="manager-product-status"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as ManagerProductStatus);
              setPage(1);
              setConfirmingId(null);
            }}
          >
            {MANAGER_PRODUCT_STATUSES.map((option) => (
              <option key={option} value={option}>
                {PRODUCT_STATUS_LABELS[option]}
              </option>
            ))}
          </Select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="manager-product-sort" className="block text-sm font-semibold text-forest">
            Sort by
          </label>
          <Select
            id="manager-product-sort"
            value={sort}
            onChange={(event) => {
              setSort(event.target.value as ManagerProductSort);
              setPage(1);
              setConfirmingId(null);
            }}
          >
            {MANAGER_PRODUCT_SORTS.map((option) => (
              <option key={option} value={option}>
                {PRODUCT_SORT_LABELS[option]}
              </option>
            ))}
          </Select>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button type="submit" size="sm">
            <Search aria-hidden="true" />
            Search
          </Button>
          {hasFilters ? (
            <Button type="button" size="sm" variant="ghost" onClick={clearFilters}>
              Clear filters
            </Button>
          ) : null}
        </div>
      </form>

      <div className="mt-5">
        {productsQuery.isPending ? (
          <ProductListSkeleton />
        ) : productsQuery.isError ? (
          isAuthFailure(productsQuery.error) ? (
            <div className="rounded-2xl border border-line bg-paper p-6 text-center shadow-soft">
              <h3 className="text-lg font-bold text-forest">Please sign in again.</h3>
              <p className="mt-1 text-sm text-muted">
                Your session has expired. Sign in to manage your products.
              </p>
              <Button asChild className="mt-4">
                <Link href={buildLoginHref(ROUTES.managerStore)}>Log in</Link>
              </Button>
            </div>
          ) : (
            <div className="rounded-2xl border border-line bg-paper p-6 text-center shadow-soft">
              <h3 className="text-lg font-bold text-forest">We couldn&apos;t load your products.</h3>
              <p className="mt-1 text-sm text-muted">
                {apiErrorMessage(productsQuery.error, "The product service is temporarily unavailable.")}
              </p>
              <Button
                type="button"
                variant="secondary"
                className="mt-4"
                onClick={() => void productsQuery.refetch()}
              >
                <RefreshCw aria-hidden="true" />
                Try again
              </Button>
            </div>
          )
        ) : (
          <>
            {productsQuery.data.products.length === 0 ? (
              <EmptyState
                icon={Package}
                eyebrow={hasFilters ? "No matches" : "No products yet"}
                title={
                  hasFilters ? "No products match these filters." : "Your store has no products yet."
                }
                description={
                  hasFilters
                    ? "Try a different search term or status filter, or clear the filters to see every product."
                    : "Add your first product so customers can start ordering from your store."
                }
                titleAs="h3"
                className="rounded-2xl border border-line bg-paper px-6 py-12 shadow-soft"
                actions={
                  hasFilters ? (
                    <Button type="button" variant="secondary" onClick={clearFilters}>
                      Clear filters
                    </Button>
                  ) : (
                    <Button asChild>
                      <Link href={ROUTES.managerProductNew}>
                        <PackagePlus aria-hidden="true" />
                        Add product
                      </Link>
                    </Button>
                  )
                }
              />
            ) : (
              <div
                className="space-y-4"
                aria-busy={productsQuery.isFetching || undefined}
              >
                {productsQuery.data.products.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    confirming={confirmingId === product.id}
                    onAskDelete={() => setConfirmingId(product.id)}
                    onCancelDelete={() => setConfirmingId(null)}
                  />
                ))}
              </div>
            )}

            {productsQuery.data.meta.totalPages > 1 ? (
              <nav
                aria-label="Products pagination"
                className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-paper px-4 py-3 shadow-soft sm:px-5"
              >
                <p className="text-xs font-medium text-muted">
                  Page {productsQuery.data.meta.page} of {productsQuery.data.meta.totalPages} ·{" "}
                  {productsQuery.data.meta.total}{" "}
                  {productsQuery.data.meta.total === 1 ? "product" : "products"}
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() => {
                      setConfirmingId(null);
                      setPage((current) => Math.max(1, current - 1));
                    }}
                  >
                    <ChevronLeft aria-hidden="true" />
                    Previous
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={page >= productsQuery.data.meta.totalPages}
                    onClick={() => {
                      setConfirmingId(null);
                      setPage((current) =>
                        Math.min(productsQuery.data.meta.totalPages, current + 1),
                      );
                    }}
                  >
                    Next
                    <ChevronRight aria-hidden="true" />
                  </Button>
                </div>
              </nav>
            ) : null}
          </>
        )}
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* Page view                                                                  */
/* -------------------------------------------------------------------------- */

export function ManagerStoreView() {
  const storeQuery = useManagerStore();

  if (storeQuery.isPending) {
    return (
      <div className="container-page py-10 sm:py-14">
        <StoreHeader />
        <ManagerSkeleton />
      </div>
    );
  }

  if (storeQuery.isError) {
    const error = storeQuery.error;

    if (isAuthFailure(error)) {
      return (
        <div className="container-page py-10 sm:py-14">
          <StoreHeader />
          <div className="mx-auto mt-8 max-w-xl rounded-3xl border border-line bg-paper px-6 py-10 text-center shadow-soft">
            <h2 className="text-heading text-forest">Please sign in to manage your store.</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Your session has expired. Sign in again to manage your store.
            </p>
            <Button asChild className="mt-5">
              <Link href={buildLoginHref(ROUTES.managerStore)}>Log in</Link>
            </Button>
          </div>
        </div>
      );
    }

    if (isStoreMissing(error)) {
      return (
        <div className="container-page py-10 sm:py-14">
          <StoreHeader />
          <div className="mt-8 rounded-3xl border border-line bg-paper px-6 py-10 shadow-soft sm:px-10">
            <EmptyState
              icon={StoreIcon}
              eyebrow="Store assignment pending"
              title="No store assigned yet"
              description="No store is assigned to your manager account yet. Please contact an administrator."
              titleAs="h2"
              actions={
                <Button asChild variant="secondary">
                  <Link href={ROUTES.managerProfile}>View profile</Link>
                </Button>
              }
            />
          </div>
        </div>
      );
    }

    return (
      <div className="container-page py-10 sm:py-14">
        <StoreHeader />
        <div className="mx-auto mt-8 max-w-xl rounded-3xl border border-line bg-paper px-6 py-10 text-center shadow-soft">
          <h2 className="text-heading text-forest">We couldn&apos;t load your store.</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            {apiErrorMessage(error, "The store service is temporarily unavailable.")}
          </p>
          <Button
            type="button"
            variant="secondary"
            className="mt-5"
            onClick={() => void storeQuery.refetch()}
          >
            <RefreshCw aria-hidden="true" />
            Try again
          </Button>
        </div>
      </div>
    );
  }

  const store = storeQuery.data;

  return (
    <div className="container-page py-10 sm:py-14">
      <StoreHeader />
      <div className="mt-8">
        <StoreDetailsForm store={store} />
      </div>
      <ProductsSection />
    </div>
  );
}
