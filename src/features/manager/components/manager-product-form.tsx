"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowLeft,
  ImageUp,
  PackagePlus,
  RefreshCw,
  Save,
  Store as StoreIcon,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { EmptyState } from "@/components/shared/empty-state";
import { FormAlert } from "@/components/shared/form-alert";
import { FormField } from "@/components/shared/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import type { ManagerCategoryOption } from "@/features/manager/manager-api";
import { ManagerHeader } from "@/features/manager/components/manager-header";
import {
  useCreateManagerProduct,
  useManagerCategories,
  useManagerProduct,
  useManagerStore,
  useUpdateManagerProduct,
} from "@/features/manager/use-manager";
import { ApiError, browserUploadImage } from "@/lib/api";
import { apiErrorMessage, isApiErrorCode } from "@/lib/auth-errors";
import {
  buildLoginHref,
  getManagerProductEditPath,
  ROUTES,
} from "@/lib/routes";
import type {
  ManagerProduct,
  ManagerProductUpdateInput,
} from "@/types/manager";

/* Mirrors server/src/modules/products/product.validation.ts (৳10,00,000 max). */
const MAX_PRICE_POISHA = 100_000_000;
const MAX_STOCK = 1_000_000;
const MAX_LOW_STOCK_THRESHOLD = 100_000;
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

/** Converts a BDT amount string ("120", "120.5", "120.50") to integer poisha. */
export function parseBdtToPoisha(raw: string): number | null {
  const trimmed = raw.trim();
  if (!/^\d+(?:\.\d{1,2})?$/.test(trimmed)) return null;
  const [wholePart, fracPart = ""] = trimmed.split(".");
  const whole = Number(wholePart);
  const frac = Number(fracPart.padEnd(2, "0"));
  if (!Number.isFinite(whole) || !Number.isFinite(frac)) return null;
  const poisha = whole * 100 + frac;
  return Number.isSafeInteger(poisha) ? poisha : null;
}

/** Formats integer poisha as a plain BDT amount for editing. */
export function poishaToBdt(poisha: number | null | undefined): string {
  if (poisha === null || poisha === undefined) return "";
  const whole = Math.floor(poisha / 100);
  const frac = poisha % 100;
  return frac === 0 ? String(whole) : `${whole}.${String(frac).padStart(2, "0")}`;
}

function parseInteger(raw: string): number | null {
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const parsed = Number(trimmed);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

const priceStringSchema = z
  .string()
  .trim()
  .min(1, "Regular price is required.")
  .refine((value) => {
    const poisha = parseBdtToPoisha(value);
    return poisha !== null && poisha <= MAX_PRICE_POISHA;
  }, "Enter a valid price in BDT up to ৳1,000,000 (e.g. 120 or 120.50).");

const optionalPriceStringSchema = z
  .string()
  .trim()
  .refine((value) => {
    if (value === "") return true;
    const poisha = parseBdtToPoisha(value);
    return poisha !== null && poisha <= MAX_PRICE_POISHA;
  }, "Enter a valid discounted price in BDT up to ৳1,000,000, or leave blank.");

const productFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Product name must be at least 2 characters.")
      .max(140, "Product name must be at most 140 characters."),
    category: z.string().min(1, "Choose a category."),
    description: z
      .string()
      .trim()
      .min(10, "Description must be at least 10 characters.")
      .max(3000, "Description must be at most 3000 characters."),
    unit: z
      .string()
      .trim()
      .min(1, "Unit is required.")
      .max(40, "Unit must be at most 40 characters."),
    regularPrice: priceStringSchema,
    discountedPrice: optionalPriceStringSchema,
    stock: z
      .string()
      .trim()
      .refine((value) => {
        const parsed = parseInteger(value);
        return parsed !== null && parsed <= MAX_STOCK;
      }, "Stock must be a whole number between 0 and 1,000,000."),
    lowStockThreshold: z
      .string()
      .trim()
      .refine((value) => {
        const parsed = parseInteger(value);
        return parsed !== null && parsed <= MAX_LOW_STOCK_THRESHOLD;
      }, "Low-stock threshold must be a whole number between 0 and 100,000."),
    imageUrl: z
      .string()
      .trim()
      .max(500, "Image URL must be at most 500 characters.")
      .refine((value) => {
        if (value === "") return true;
        try {
          const url = new URL(value);
          return url.protocol === "http:" || url.protocol === "https:";
        } catch {
          return false;
        }
      }, "Enter a valid http(s) image URL."),
    isActive: z.boolean(),
  })
  .superRefine((values, ctx) => {
    const regular = parseBdtToPoisha(values.regularPrice);
    const discounted =
      values.discountedPrice.trim() === "" ? null : parseBdtToPoisha(values.discountedPrice);
    if (regular !== null && discounted !== null && discounted > regular) {
      ctx.addIssue({
        code: "custom",
        path: ["discountedPrice"],
        message: "Discounted price cannot be greater than the regular price.",
      });
    }
  });

type ProductFormValues = z.infer<typeof productFormSchema>;

const EMPTY_VALUES: ProductFormValues = {
  name: "",
  category: "",
  description: "",
  unit: "",
  regularPrice: "",
  discountedPrice: "",
  stock: "0",
  lowStockThreshold: "10",
  imageUrl: "",
  isActive: true,
};

function valuesFromProduct(product: ManagerProduct): ProductFormValues {
  return {
    name: product.name,
    category: product.category.id,
    description: product.description,
    unit: product.unit,
    regularPrice: poishaToBdt(product.regularPrice),
    discountedPrice: poishaToBdt(product.discountedPrice),
    stock: String(product.stock),
    lowStockThreshold: String(product.lowStockThreshold),
    imageUrl: product.images[0] ?? "",
    isActive: product.isActive,
  };
}

function isAuthFailure(error: unknown): boolean {
  return (
    (error instanceof ApiError && error.status === 401) ||
    isApiErrorCode(error, "UNAUTHENTICATED", "INVALID_ACCESS_TOKEN", "INVALID_REFRESH_TOKEN")
  );
}

function isProductMissing(error: unknown): boolean {
  return (
    (error instanceof ApiError && error.status === 404) ||
    isApiErrorCode(error, "PRODUCT_NOT_FOUND")
  );
}

function isStoreMissing(error: unknown): boolean {
  return isApiErrorCode(error, "MANAGER_STORE_NOT_FOUND");
}

function ProductFormHeader({ mode }: { mode: "create" | "edit" }) {
  return (
    <ManagerHeader
      eyebrow="Manager workspace"
      title={mode === "create" ? "Add product" : "Edit product"}
      description={
        mode === "create"
          ? "List a new product in your assigned store with pricing, stock and a product image."
          : "Update product details and pricing. Stock quantities are managed from My store."
      }
      actions={
        <Button asChild size="sm" variant="secondary">
          <Link href={ROUTES.managerStore}>
            <ArrowLeft aria-hidden="true" />
            Back to my store
          </Link>
        </Button>
      }
    />
  );
}

function ProductFormSkeleton({ mode }: { mode: "create" | "edit" }) {
  return (
    <div className="container-page py-10 sm:py-14">
      <ProductFormHeader mode={mode} />
      <div
        className="mt-8 space-y-5 rounded-2xl border border-line bg-paper p-5 shadow-soft sm:p-6"
        aria-busy="true"
        aria-label="Loading product form"
      >
        <Skeleton className="h-5 w-40" />
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-11 w-full rounded-xl" />
          </div>
          <div className="space-y-2">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-11 w-full rounded-xl" />
          </div>
        </div>
        <div className="space-y-2">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-28 w-full rounded-xl" />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          {[0, 1, 2].map((field) => (
            <div key={field} className="space-y-2">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-11 w-full rounded-xl" />
            </div>
          ))}
        </div>
        <Skeleton className="h-11 w-36 rounded-xl" />
      </div>
    </div>
  );
}

type ProductFormBodyProps = {
  mode: "create" | "edit";
  product?: ManagerProduct;
  storeName: string;
  categories: ManagerCategoryOption[];
};

function ProductFormBody({ mode, product, storeName, categories }: ProductFormBodyProps) {
  const router = useRouter();
  const createProduct = useCreateManagerProduct();
  const updateProduct = useUpdateManagerProduct();
  const [formError, setFormError] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<{ message: string; code?: string } | null>(
    null,
  );
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const extraImages = product?.images.slice(1) ?? [];

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues: product ? valuesFromProduct(product) : EMPTY_VALUES,
  });

  const busy = isSubmitting || createProduct.isPending || updateProduct.isPending;

  const categoryIsListed =
    product !== undefined && categories.some((category) => category.id === product.category.id);
  const categoryOptions: ManagerCategoryOption[] =
    product && !categoryIsListed
      ? [
          {
            id: product.category.id,
            name: `${product.category.name} (inactive)`,
            slug: product.category.slug,
          },
          ...categories,
        ]
      : categories;

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    setUploadError(null);

    const regularPrice = parseBdtToPoisha(values.regularPrice);
    const discountedRaw = values.discountedPrice.trim();
    const discountedPrice = discountedRaw === "" ? null : parseBdtToPoisha(discountedRaw);
    const lowStockThreshold = parseInteger(values.lowStockThreshold);
    const imageUrl = values.imageUrl.trim();
    const images =
      imageUrl === ""
        ? [...extraImages]
        : [imageUrl, ...extraImages.filter((url) => url !== imageUrl)];

    if (
      regularPrice === null ||
      (discountedRaw !== "" && discountedPrice === null) ||
      lowStockThreshold === null
    ) {
      setFormError("Please review the price and stock fields.");
      return;
    }

    const common = {
      name: values.name.trim(),
      description: values.description.trim(),
      unit: values.unit.trim(),
      regularPrice,
      discountedPrice,
      lowStockThreshold,
      images,
      isActive: values.isActive,
    };

    try {
      if (product) {
        const input: ManagerProductUpdateInput = {
          ...common,
          ...(values.category !== product.category.id ? { category: values.category } : {}),
        };
        await updateProduct.mutateAsync({ productId: product.id, input });
        toast.success("Product updated.");
      } else {
        const stock = parseInteger(values.stock);
        if (stock === null) {
          setFormError("Please review the stock quantity.");
          return;
        }
        await createProduct.mutateAsync({
          ...common,
          category: values.category,
          stock,
        });
        toast.success("Product added.");
      }
      router.push(ROUTES.managerStore);
    } catch (caught) {
      setFormError(apiErrorMessage(caught));
    }
  });

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setUploadError(null);
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setUploadError({ message: "Choose a JPG, PNG or WebP image." });
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setUploadError({ message: "Image must be 5 MB or smaller." });
      return;
    }

    setUploading(true);
    try {
      const result = await browserUploadImage(file, "products");
      setValue("imageUrl", result.url, { shouldDirty: true, shouldValidate: true });
      toast.success("Image uploaded.");
    } catch (caught) {
      const code = caught instanceof ApiError ? caught.code : undefined;
      setUploadError({ message: apiErrorMessage(caught), code });
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  return (
    <div className="container-page py-10 sm:py-14">
      <ProductFormHeader mode={mode} />

      <form
        onSubmit={onSubmit}
        noValidate
        className="mt-8 space-y-6 rounded-2xl border border-line bg-paper p-5 shadow-soft sm:p-6"
      >
        <div>
          <h2 className="text-lg font-bold tracking-[-0.02em] text-forest">Product details</h2>
          <p className="mt-1 text-sm leading-relaxed text-muted">
            Fields marked optional can be left blank. Prices are entered in Bangladeshi Taka (BDT)
            and stored securely on the server.
          </p>
        </div>

        {formError ? <FormAlert tone="error">{formError}</FormAlert> : null}

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField id="product-name" label="Product name" error={errors.name?.message}>
            <Input
              id="product-name"
              placeholder="e.g. Fresh Tomatoes"
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? "product-name-error" : undefined}
              {...register("name")}
            />
          </FormField>

          <FormField id="product-category" label="Category" error={errors.category?.message}>
            <Select
              id="product-category"
              aria-invalid={Boolean(errors.category)}
              aria-describedby={errors.category ? "product-category-error" : undefined}
              {...register("category")}
            >
              <option value="">Choose a category</option>
              {categoryOptions.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </Select>
          </FormField>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            id="product-store"
            label="Store"
            hint="Fixed to your assigned store"
          >
            <Input
              id="product-store"
              value={storeName}
              readOnly
              disabled
              aria-describedby="product-store-hint"
            />
            <p id="product-store-hint" className="text-xs leading-relaxed text-muted">
              Products always belong to the store assigned to your manager account.
            </p>
          </FormField>

          <FormField
            id="product-unit"
            label="Unit"
            hint="e.g. 1 kg, 500 g, 1 piece"
            error={errors.unit?.message}
          >
            <Input
              id="product-unit"
              placeholder="1 kg"
              aria-invalid={Boolean(errors.unit)}
              aria-describedby={errors.unit ? "product-unit-error" : undefined}
              {...register("unit")}
            />
          </FormField>
        </div>

        <FormField id="product-description" label="Description" error={errors.description?.message}>
          <Textarea
            id="product-description"
            rows={5}
            placeholder="Describe freshness, origin, packaging and anything customers should know."
            aria-invalid={Boolean(errors.description)}
            aria-describedby={errors.description ? "product-description-error" : undefined}
            {...register("description")}
          />
        </FormField>

        <fieldset className="space-y-4 rounded-2xl border border-line bg-cream/35 p-4 sm:p-5">
          <legend className="px-1 text-base font-bold tracking-[-0.015em] text-forest">
            Pricing &amp; stock
          </legend>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="product-regular-price"
              label="Regular price (BDT)"
              hint="e.g. 120 or 120.50"
              error={errors.regularPrice?.message}
            >
              <Input
                id="product-regular-price"
                inputMode="decimal"
                placeholder="120"
                aria-invalid={Boolean(errors.regularPrice)}
                aria-describedby={errors.regularPrice ? "product-regular-price-error" : undefined}
                {...register("regularPrice")}
              />
            </FormField>

            <FormField
              id="product-discounted-price"
              label="Discounted price (BDT)"
              optional
              hint="Leave blank for no discount"
              error={errors.discountedPrice?.message}
            >
              <Input
                id="product-discounted-price"
                inputMode="decimal"
                placeholder="99"
                aria-invalid={Boolean(errors.discountedPrice)}
                aria-describedby={
                  errors.discountedPrice ? "product-discounted-price-error" : undefined
                }
                {...register("discountedPrice")}
              />
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {mode === "create" ? (
              <FormField id="product-stock" label="Stock quantity" error={errors.stock?.message}>
                <Input
                  id="product-stock"
                  inputMode="numeric"
                  placeholder="0"
                  aria-invalid={Boolean(errors.stock)}
                  aria-describedby={errors.stock ? "product-stock-error" : undefined}
                  {...register("stock")}
                />
              </FormField>
            ) : (
              <div className="rounded-xl border border-line bg-paper p-3.5">
                <p className="flex items-center gap-2 text-sm font-semibold text-forest">
                  <StoreIcon className="size-4 text-leaf-deep" aria-hidden="true" />
                  Current stock: {product?.stock ?? 0}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-muted">
                  Stock quantities are changed separately from{" "}
                  <Link
                    href={ROUTES.managerStore}
                    className="font-semibold text-forest underline underline-offset-2"
                  >
                    My store inventory
                  </Link>
                  .
                </p>
              </div>
            )}

            <FormField
              id="product-low-stock"
              label="Low-stock threshold"
              hint="Alert at or below this level"
              error={errors.lowStockThreshold?.message}
            >
              <Input
                id="product-low-stock"
                inputMode="numeric"
                placeholder="10"
                aria-invalid={Boolean(errors.lowStockThreshold)}
                aria-describedby={errors.lowStockThreshold ? "product-low-stock-error" : undefined}
                {...register("lowStockThreshold")}
              />
            </FormField>
          </div>
        </fieldset>

        <fieldset className="space-y-4 rounded-2xl border border-line bg-cream/35 p-4 sm:p-5">
          <legend className="px-1 text-base font-bold tracking-[-0.015em] text-forest">
            Product image
          </legend>

          <FormField
            id="product-image-url"
            label="Primary image URL"
            optional
            hint="http(s) image link"
            error={errors.imageUrl?.message}
          >
            <Input
              id="product-image-url"
              type="url"
              inputMode="url"
              placeholder="https://example.com/product.jpg"
              aria-invalid={Boolean(errors.imageUrl)}
              aria-describedby={
                errors.imageUrl ? "product-image-url-error" : "product-image-upload-hint"
              }
              {...register("imageUrl")}
            />
          </FormField>

          <div className="rounded-xl border border-line bg-paper p-4">
            <p className="text-sm font-bold text-forest">Upload an image</p>
            <p id="product-image-upload-hint" className="mt-1 text-xs leading-relaxed text-muted">
              Paste an image URL above, or upload a JPG, PNG or WebP file up to 5 MB. Uploaded
              images fill the primary image URL automatically.
            </p>
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <input
                ref={fileInputRef}
                id="product-image-upload"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(event) => void handleFileChange(event)}
                disabled={uploading || busy}
                aria-label="Upload product image"
                aria-describedby="product-image-upload-hint"
                className="block max-w-full text-xs text-muted file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-forest file:px-3 file:py-2 file:text-xs file:font-semibold file:text-cream disabled:opacity-60"
              />
              {uploading ? (
                <span
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-forest"
                  role="status"
                >
                  <ImageUp className="size-4 animate-pulse" aria-hidden="true" />
                  Uploading…
                </span>
              ) : null}
            </div>
            {uploadError ? (
              <FormAlert
                tone={uploadError.code === "UPLOAD_NOT_CONFIGURED" ? "warning" : "error"}
                className="mt-3"
              >
                {uploadError.message}
              </FormAlert>
            ) : null}
            {extraImages.length > 0 ? (
              <p className="mt-3 text-xs leading-relaxed text-muted">
                {extraImages.length} additional existing{" "}
                {extraImages.length === 1 ? "image is" : "images are"} kept when you save changes.
              </p>
            ) : null}
          </div>
        </fieldset>

        <label
          htmlFor="product-active"
          className="flex items-start gap-2.5 rounded-xl border border-line bg-paper p-3.5 text-sm font-semibold text-forest"
        >
          <input
            id="product-active"
            type="checkbox"
            className="mt-0.5 size-4 shrink-0 accent-forest"
            {...register("isActive")}
          />
          <span>
            Active (visible in the storefront)
            <span className="mt-0.5 block text-xs font-normal leading-relaxed text-muted">
              Inactive products stay in your store but are hidden from customers.
            </span>
          </span>
        </label>

        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" loading={busy} disabled={uploading}>
            {busy ? null : mode === "create" ? (
              <PackagePlus aria-hidden="true" />
            ) : (
              <Save aria-hidden="true" />
            )}
            {mode === "create" ? "Add product" : "Save changes"}
          </Button>
          <Button asChild variant="ghost">
            <Link href={ROUTES.managerStore}>Cancel</Link>
          </Button>
        </div>
      </form>
    </div>
  );
}

function StoreProblemCard({
  error,
  onRetry,
}: {
  error: unknown;
  onRetry: () => void;
}) {
  if (isAuthFailure(error)) {
    return (
      <div className="container-page py-10 sm:py-14">
        <ProductFormHeader mode="create" />
        <div className="mx-auto mt-8 max-w-xl rounded-3xl border border-line bg-paper px-6 py-10 text-center shadow-soft">
          <h2 className="text-heading text-forest">Please sign in to add a product.</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Your session has expired. Sign in again to add products to your store.
          </p>
          <Button asChild className="mt-5">
            <Link href={buildLoginHref(ROUTES.managerProductNew)}>Log in</Link>
          </Button>
        </div>
      </div>
    );
  }

  if (isStoreMissing(error)) {
    return (
      <div className="container-page py-10 sm:py-14">
        <ProductFormHeader mode="create" />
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
      <ProductFormHeader mode="create" />
      <div className="mx-auto mt-8 max-w-xl rounded-3xl border border-line bg-paper px-6 py-10 text-center shadow-soft">
        <h2 className="text-heading text-forest">We couldn&apos;t load your store.</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          {apiErrorMessage(error, "The store service is temporarily unavailable.")}
        </p>
        <Button type="button" variant="secondary" className="mt-5" onClick={onRetry}>
          <RefreshCw aria-hidden="true" />
          Try again
        </Button>
      </div>
    </div>
  );
}

function CategoriesProblemCard({
  mode,
  error,
  onRetry,
}: {
  mode: "create" | "edit";
  error: unknown;
  onRetry: () => void;
}) {
  return (
    <div className="container-page py-10 sm:py-14">
      <ProductFormHeader mode={mode} />
      <div className="mx-auto mt-8 max-w-xl rounded-3xl border border-line bg-paper px-6 py-10 text-center shadow-soft">
        <h2 className="text-heading text-forest">We couldn&apos;t load product categories.</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          {apiErrorMessage(error, "The category service is temporarily unavailable.")}
        </p>
        <Button type="button" variant="secondary" className="mt-5" onClick={onRetry}>
          <RefreshCw aria-hidden="true" />
          Try again
        </Button>
      </div>
    </div>
  );
}

function CreateProductForm() {
  const storeQuery = useManagerStore();
  const categoriesQuery = useManagerCategories();

  if (storeQuery.isError) {
    return (
      <StoreProblemCard
        error={storeQuery.error}
        onRetry={() => void storeQuery.refetch()}
      />
    );
  }

  if (categoriesQuery.isError) {
    return (
      <CategoriesProblemCard
        mode="create"
        error={categoriesQuery.error}
        onRetry={() => void categoriesQuery.refetch()}
      />
    );
  }

  if (storeQuery.isPending || categoriesQuery.isPending) {
    return <ProductFormSkeleton mode="create" />;
  }

  return (
    <ProductFormBody
      mode="create"
      storeName={storeQuery.data.name}
      categories={categoriesQuery.data}
    />
  );
}

function EditProductForm({ productId }: { productId: string }) {
  const productQuery = useManagerProduct(productId);
  const categoriesQuery = useManagerCategories();

  if (productQuery.isError) {
    const error = productQuery.error;

    if (isAuthFailure(error)) {
      return (
        <div className="container-page py-10 sm:py-14">
          <ProductFormHeader mode="edit" />
          <div className="mx-auto mt-8 max-w-xl rounded-3xl border border-line bg-paper px-6 py-10 text-center shadow-soft">
            <h2 className="text-heading text-forest">Please sign in to edit this product.</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Your session has expired. Sign in again to update your products.
            </p>
            <Button asChild className="mt-5">
              <Link href={buildLoginHref(getManagerProductEditPath(productId))}>Log in</Link>
            </Button>
          </div>
        </div>
      );
    }

    if (isProductMissing(error)) {
      return (
        <div className="container-page py-10 sm:py-14">
          <ProductFormHeader mode="edit" />
          <div className="mt-8 rounded-3xl border border-line bg-paper px-6 py-10 shadow-soft sm:px-10">
            <EmptyState
              icon={PackagePlus}
              eyebrow="Product not found"
              title="We couldn't find that product."
              description="The product may have been deleted, or it belongs to a different store. Check your store's product list."
              titleAs="h2"
              actions={
                <Button asChild size="lg">
                  <Link href={ROUTES.managerStore}>Back to my store</Link>
                </Button>
              }
            />
          </div>
        </div>
      );
    }

    return (
      <div className="container-page py-10 sm:py-14">
        <ProductFormHeader mode="edit" />
        <div className="mx-auto mt-8 max-w-xl rounded-3xl border border-line bg-paper px-6 py-10 text-center shadow-soft">
          <h2 className="text-heading text-forest">We couldn&apos;t load this product.</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            {apiErrorMessage(error, "The product service is temporarily unavailable.")}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Button type="button" variant="secondary" onClick={() => void productQuery.refetch()}>
              <RefreshCw aria-hidden="true" />
              Try again
            </Button>
            <Button asChild variant="ghost">
              <Link href={ROUTES.managerStore}>Back to my store</Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (categoriesQuery.isError) {
    return (
      <CategoriesProblemCard
        mode="edit"
        error={categoriesQuery.error}
        onRetry={() => void categoriesQuery.refetch()}
      />
    );
  }

  if (productQuery.isPending || categoriesQuery.isPending) {
    return <ProductFormSkeleton mode="edit" />;
  }

  const product = productQuery.data;
  return (
    <ProductFormBody
      mode="edit"
      product={product}
      storeName={product.store.name}
      categories={categoriesQuery.data}
    />
  );
}

/** Add or edit a product for the signed-in manager's assigned store. */
export function ManagerProductForm({ productId }: { productId?: string }) {
  return productId ? <EditProductForm productId={productId} /> : <CreateProductForm />;
}
