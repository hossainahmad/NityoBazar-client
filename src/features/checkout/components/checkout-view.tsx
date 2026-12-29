"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  CircleCheck,
  CreditCard,
  MapPin,
  RefreshCw,
  ShieldCheck,
  ShoppingBasket,
  Store,
  Truck,
  Wallet,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { EmptyState } from "@/components/shared/empty-state";
import { FormAlert } from "@/components/shared/form-alert";
import { FormField } from "@/components/shared/form-field";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useCartQuery } from "@/features/cart/use-cart";
import { CheckoutSkeleton } from "@/features/checkout/components/checkout-skeleton";
import {
  placeOrderRequest,
  previewCheckoutRequest,
} from "@/features/orders/order-api";
import { useProfileQuery } from "@/features/profile/use-profile";
import { ApiError } from "@/lib/api";
import { apiErrorMessage, isApiErrorCode } from "@/lib/auth-errors";
import { formatBDT } from "@/lib/format";
import { queryKeys } from "@/lib/query-keys";
import { buildLoginHref, getOrderPath } from "@/lib/routes";
import {
  deliveryAddressSchema,
  type DeliveryAddressFormValues,
} from "@/lib/validation";
import { cn } from "@/lib/utils";
import { useAuth } from "@/providers/auth-provider";
import type { CartSummary, ResolvedCart } from "@/types/cart";
import type {
  CheckoutPreview,
  DeliveryAddressInput,
  PaymentMethod,
} from "@/types/orders";
import type { ProfileAddress } from "@/types/profile";
import { useQueryClient } from "@tanstack/react-query";

type CheckoutStep = "address" | "review";

function toDeliveryAddress(values: DeliveryAddressFormValues): DeliveryAddressInput {
  const city = values.city.trim();
  const note = values.note.trim();
  return {
    name: values.name.trim(),
    phone: values.phone.trim(),
    address: values.address.trim(),
    ...(city ? { city } : {}),
    ...(note ? { note } : {}),
  };
}

function formValuesFromProfileAddress(address: ProfileAddress): DeliveryAddressFormValues {
  return {
    name: address.recipient,
    phone: address.phone,
    address: address.address,
    city: address.city || "Dhaka",
    note: "",
  };
}

function isAuthFailure(error: unknown): boolean {
  return (
    (error instanceof ApiError && error.status === 401) ||
    isApiErrorCode(error, "UNAUTHENTICATED", "INVALID_ACCESS_TOKEN", "INVALID_REFRESH_TOKEN")
  );
}

function isCartStateFailure(error: unknown): boolean {
  return isApiErrorCode(error, "CART_EMPTY", "CART_ITEMS_UNAVAILABLE");
}

function SummarySidebar({
  summary,
  note,
  children,
}: {
  summary: CartSummary;
  note: string;
  children?: React.ReactNode;
}) {
  return (
    <aside
      aria-label="Order summary"
      className="space-y-4 rounded-2xl border border-line bg-paper p-5 shadow-soft sm:p-6 lg:sticky lg:top-24"
    >
      <h2 className="text-lg font-bold tracking-[-0.02em] text-forest">Order summary</h2>

      <dl className="space-y-2 text-sm">
        <div className="flex items-center justify-between gap-3">
          <dt className="text-muted">Items</dt>
          <dd className="font-semibold text-forest">{summary.itemCount}</dd>
        </div>
        <div className="flex items-center justify-between gap-3">
          <dt className="text-muted">Subtotal</dt>
          <dd className="font-semibold text-forest">{formatBDT(summary.subtotal)}</dd>
        </div>
        {summary.discountTotal > 0 ? (
          <div className="flex items-center justify-between gap-3">
            <dt className="text-muted">Discounts</dt>
            <dd className="font-semibold text-success">-{formatBDT(summary.discountTotal)}</dd>
          </div>
        ) : null}
        <div className="flex items-center justify-between gap-3">
          <dt className="text-muted">Delivery</dt>
          <dd className="font-semibold text-forest">
            {summary.deliveryCharge === 0 ? "Free" : formatBDT(summary.deliveryCharge)}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-3 border-t border-line pt-2.5 text-base">
          <dt className="font-bold text-forest">Total</dt>
          <dd className="font-extrabold text-forest">{formatBDT(summary.total)}</dd>
        </div>
      </dl>

      <p className="flex items-start gap-2 rounded-xl bg-cream/70 px-3 py-2.5 text-xs leading-relaxed text-muted">
        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-leaf-deep" aria-hidden="true" />
        <span>{note}</span>
      </p>

      {children}
    </aside>
  );
}

function CheckoutShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="container-page py-10 sm:py-14">
      <header className="max-w-2xl">
        <p className="text-overline uppercase text-gold-deep">Checkout</p>
        <h1 className="mt-2 text-title text-forest">Checkout</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted sm:text-base">
          Confirm where your groceries should go, review the server-validated totals and pick how
          you want to pay.
        </p>
      </header>
      <div className="mt-8">{children}</div>
    </div>
  );
}

function StepIndicator({ step }: { step: CheckoutStep }) {
  const steps: Array<{ id: CheckoutStep; number: string; label: string }> = [
    { id: "address", number: "1", label: "Delivery details" },
    { id: "review", number: "2", label: "Review & payment" },
  ];
  const currentIndex = step === "address" ? 0 : 1;

  return (
    <ol className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm" aria-label="Checkout steps">
      {steps.map((item, index) => {
        const active = item.id === step;
        const complete = index < currentIndex;
        return (
          <li key={item.id} className="flex items-center gap-3">
            {index > 0 ? <span aria-hidden="true" className="h-px w-8 bg-line-strong" /> : null}
            <span
              aria-current={active ? "step" : undefined}
              className={cn(
                "inline-flex items-center gap-2 font-semibold",
                active ? "text-forest" : complete ? "text-leaf-deep" : "text-muted",
              )}
            >
              <span
                className={cn(
                  "inline-flex size-6 items-center justify-center rounded-full border text-xs font-bold",
                  active
                    ? "border-forest bg-forest text-cream"
                    : complete
                      ? "border-leaf/40 bg-leaf-soft text-leaf-deep"
                      : "border-line-strong bg-paper text-muted",
                )}
              >
                {complete ? <Check className="size-3.5" aria-hidden="true" /> : item.number}
              </span>
              {item.label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function ReviewGroupCard({ group }: { group: CheckoutPreview["groups"][number] }) {
  const store = group.store;
  const storeName = store?.name ?? "Store";

  return (
    <section
      aria-label={`Review items from ${storeName}`}
      className="overflow-hidden rounded-2xl border border-line bg-paper shadow-soft"
    >
      <div className="flex items-center gap-3 border-b border-line px-5 py-4 sm:px-6">
        <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-line bg-cream text-leaf-deep">
          {store?.logoUrl ? (
            <Image
              src={store.logoUrl}
              alt=""
              width={40}
              height={40}
              unoptimized
              className="size-full object-cover"
            />
          ) : (
            <Store className="size-5" aria-hidden="true" />
          )}
        </span>
        <div className="min-w-0">
          <p className="text-sm font-bold text-forest">{storeName}</p>
          {store?.address ? (
            <p className="mt-0.5 text-xs leading-relaxed text-muted">{store.address}</p>
          ) : null}
        </div>
      </div>

      <ul className="divide-y divide-line px-5 sm:px-6">
        {group.items
          .filter((item) => item.available && item.product)
          .map((item) => (
            <li key={item.productId} className="flex items-start justify-between gap-4 py-3.5">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-forest">{item.product!.name}</p>
                <p className="mt-0.5 text-xs text-muted">
                  {item.quantity} × {formatBDT(item.product!.effectivePrice)} · {item.product!.unit}
                </p>
              </div>
              <span className="shrink-0 text-sm font-bold text-forest">
                {formatBDT(item.lineTotal)}
              </span>
            </li>
          ))}
      </ul>

      <dl className="space-y-1.5 border-t border-line bg-cream/50 px-5 py-4 text-sm sm:px-6">
        <div className="flex items-center justify-between gap-3">
          <dt className="text-muted">Subtotal</dt>
          <dd className="font-semibold text-forest">{formatBDT(group.summary.subtotal)}</dd>
        </div>
        <div className="flex items-center justify-between gap-3">
          <dt className="text-muted">Delivery</dt>
          <dd className="font-semibold text-forest">
            {group.summary.freeDeliveryApplied
              ? "Free"
              : formatBDT(group.summary.deliveryCharge)}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-3 border-t border-line pt-2 text-base">
          <dt className="font-bold text-forest">Store total</dt>
          <dd className="font-extrabold text-forest">{formatBDT(group.summary.total)}</dd>
        </div>
      </dl>
    </section>
  );
}

export function CheckoutView() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const cartQuery = useCartQuery();
  const profileQuery = useProfileQuery();

  const [step, setStep] = useState<CheckoutStep>("address");
  const [preview, setPreview] = useState<CheckoutPreview | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cod");
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null);
  const [previewPending, setPreviewPending] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [redirecting, setRedirecting] = useState(false);
  const [formError, setFormError] = useState<{ message: string; code?: string } | null>(null);
  const [placeError, setPlaceError] = useState<{ message: string; code?: string } | null>(null);
  const prefilled = useRef(false);
  const placingRef = useRef(false);

  const {
    register,
    handleSubmit,
    reset,
    getValues,
    formState: { errors, isDirty },
  } = useForm<DeliveryAddressFormValues>({
    resolver: zodResolver(deliveryAddressSchema),
    defaultValues: {
      name: user?.name ?? "",
      phone: user?.phone ?? "",
      address: "",
      city: "Dhaka",
      note: "",
    },
  });

  const profile = profileQuery.data;
  const savedAddresses = profile?.addresses ?? [];
  const defaultSavedAddress =
    savedAddresses.find((address) => address.isDefault) ?? savedAddresses[0];
  const activeAddressId = selectedAddressId ?? defaultSavedAddress?.id ?? null;

  useEffect(() => {
    if (prefilled.current) return;
    if (!profile) return;
    prefilled.current = true;
    if (isDirty) return;

    if (defaultSavedAddress) {
      reset(formValuesFromProfileAddress(defaultSavedAddress));
    } else {
      reset({
        name: profile.name,
        phone: profile.phone ?? "",
        address: "",
        city: "Dhaka",
        note: "",
      });
    }
  }, [profile, defaultSavedAddress, isDirty, reset]);

  function selectSavedAddress(address: ProfileAddress) {
    setSelectedAddressId(address.id);
    reset(formValuesFromProfileAddress(address));
    setFormError(null);
  }

  const onPreview = handleSubmit(async (values) => {
    setFormError(null);
    setPreviewPending(true);
    try {
      const result = await previewCheckoutRequest({
        deliveryAddress: toDeliveryAddress(values),
        paymentMethod,
      });
      setPreview(result);
      setPaymentMethod(result.paymentMethod);
      setPlaceError(null);
      setStep("review");
    } catch (caught) {
      if (isAuthFailure(caught)) {
        router.replace(buildLoginHref("/checkout"));
        return;
      }
      const code = caught instanceof ApiError ? caught.code : undefined;
      setFormError({ message: apiErrorMessage(caught), code });
      if (isCartStateFailure(caught)) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.cart });
      }
    } finally {
      setPreviewPending(false);
    }
  });

  async function handlePlaceOrder() {
    if (!preview || placingRef.current) return;
    placingRef.current = true;
    setPlacing(true);
    setPlaceError(null);

    try {
      const result = await placeOrderRequest({
        deliveryAddress: toDeliveryAddress(getValues()),
        paymentMethod,
      });

      void queryClient.invalidateQueries({ queryKey: queryKeys.cart });
      void queryClient.invalidateQueries({ queryKey: queryKeys.orders });
      toast.success("Order placed successfully.");

      if (result.paymentUrl) {
        setRedirecting(true);
        window.location.assign(result.paymentUrl);
        return;
      }

      const firstOrder = result.orders[0];
      if (!firstOrder) {
        setPlaceError({
          message: "Your order was placed, but we couldn't find its details. Check your orders.",
          code: "INVALID_API_RESPONSE",
        });
        return;
      }

      router.replace(`${getOrderPath(firstOrder.id)}?placed=1`);
      router.refresh();
    } catch (caught) {
      if (isAuthFailure(caught)) {
        router.replace(buildLoginHref("/checkout"));
        return;
      }
      const code = caught instanceof ApiError ? caught.code : undefined;
      setPlaceError({ message: apiErrorMessage(caught), code });
      if (isCartStateFailure(caught)) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.cart });
      }
    } finally {
      placingRef.current = false;
      setPlacing(false);
    }
  }

  if (cartQuery.isPending) return <CheckoutSkeleton />;

  if (cartQuery.isError) {
    const error = cartQuery.error;
    if (isAuthFailure(error)) {
      return (
        <CheckoutShell>
          <EmptyState
            icon={ShoppingBasket}
            title="Please sign in to check out."
            description="Your session has expired. Sign in again to continue with your order."
            titleAs="h2"
            actions={
              <Button asChild>
                <Link href={buildLoginHref("/checkout")}>Log in</Link>
              </Button>
            }
          />
        </CheckoutShell>
      );
    }

    return (
      <CheckoutShell>
        <div className="mx-auto max-w-xl rounded-3xl border border-line bg-paper px-6 py-10 text-center shadow-soft">
          <h2 className="text-heading text-forest">We couldn&apos;t load checkout.</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            {apiErrorMessage(error, "The checkout service is temporarily unavailable.")}
          </p>
          <Button
            type="button"
            variant="secondary"
            className="mt-5"
            onClick={() => void cartQuery.refetch()}
          >
            <RefreshCw aria-hidden="true" />
            Try again
          </Button>
        </div>
      </CheckoutShell>
    );
  }

  const cart = cartQuery.data as ResolvedCart;
  const cartSummary = cart.summary;

  if (cart.items.length === 0) {
    return (
      <CheckoutShell>
        <EmptyState
          icon={ShoppingBasket}
          eyebrow="Nothing to check out"
          title="Your cart is empty."
          description="Add groceries to your cart before heading to checkout."
          className="rounded-3xl border border-line bg-paper px-6 py-12 shadow-soft"
          actions={
            <Button asChild size="lg">
              <Link href="/shop">
                Start shopping
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          }
        />
      </CheckoutShell>
    );
  }

  const hasUnavailable = cartSummary.unavailableCount > 0;
  const sslConfigured = preview?.paymentOptions.sslcommerz ?? false;

  return (
    <CheckoutShell>
      <StepIndicator step={step} />

      {step === "address" ? (
        <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <div className="min-w-0 space-y-6">
            {hasUnavailable ? (
              <FormAlert tone="warning" title="Some items need attention">
                <p>
                  {cartSummary.unavailableCount}{" "}
                  {cartSummary.unavailableCount === 1 ? "item is" : "items are"} no longer available.
                  Review your cart to remove or adjust{" "}
                  {cartSummary.unavailableCount === 1 ? "it" : "them"} before checking out.
                </p>
                <p className="mt-2">
                  <Link
                    href="/cart"
                    className="font-semibold text-forest underline underline-offset-4"
                  >
                    Review cart
                  </Link>
                </p>
              </FormAlert>
            ) : null}

            {savedAddresses.length > 0 ? (
              <section
                aria-labelledby="saved-address-heading"
                className="rounded-2xl border border-line bg-paper p-5 shadow-soft sm:p-6"
              >
                <h2
                  id="saved-address-heading"
                  className="flex items-center gap-2 text-lg font-bold tracking-[-0.02em] text-forest"
                >
                  <Building2 className="size-5 text-leaf-deep" aria-hidden="true" />
                  Saved addresses
                </h2>
                <p className="mt-1 text-sm leading-relaxed text-muted">
                  Pick a saved address to fill the delivery form, or keep typing a new one below.
                </p>
                <div className="mt-4 space-y-2.5" role="radiogroup" aria-labelledby="saved-address-heading">
                  {savedAddresses.map((address) => {
                    const selected = activeAddressId === address.id;
                    return (
                      <label
                        key={address.id}
                        className={cn(
                          "flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-gold",
                          selected
                            ? "border-forest bg-leaf-soft/60"
                            : "border-line-strong bg-cream/40 hover:border-forest/30",
                        )}
                      >
                        <input
                          type="radio"
                          name="saved-address"
                          value={address.id}
                          checked={selected}
                          onChange={() => selectSavedAddress(address)}
                          className="mt-0.5 size-4 accent-forest"
                        />
                        <span className="min-w-0">
                          <span className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-bold text-forest">{address.label}</span>
                            {address.isDefault ? <Badge variant="leaf">Default</Badge> : null}
                          </span>
                          <span className="mt-1 block text-sm text-forest">
                            {address.recipient} · {address.phone}
                          </span>
                          <span className="mt-0.5 block text-xs leading-relaxed text-muted">
                            {address.address}
                            {address.area ? `, ${address.area}` : ""}, {address.city}
                            {address.postcode ? ` ${address.postcode}` : ""}
                          </span>
                        </span>
                      </label>
                    );
                  })}
                </div>
              </section>
            ) : null}

            <section className="rounded-2xl border border-line bg-paper p-5 shadow-soft sm:p-6">
              <h2 className="flex items-center gap-2 text-lg font-bold tracking-[-0.02em] text-forest">
                <MapPin className="size-5 text-leaf-deep" aria-hidden="true" />
                Delivery details
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-muted">
                {activeAddressId
                  ? "Fields are pre-filled from your saved address. Changes apply to this order only."
                  : "Tell us who receives the order and where to deliver it."}
              </p>

              {formError ? (
                <FormAlert tone="error" className="mt-4">
                  <p>{formError.message}</p>
                  {formError.code === "CART_EMPTY" ? (
                    <p className="mt-2">
                      <Link
                        href="/shop"
                        className="font-semibold text-forest underline underline-offset-4"
                      >
                        Browse products
                      </Link>
                    </p>
                  ) : formError.code === "CART_ITEMS_UNAVAILABLE" ? (
                    <p className="mt-2">
                      <Link
                        href="/cart"
                        className="font-semibold text-forest underline underline-offset-4"
                      >
                        Review cart
                      </Link>
                    </p>
                  ) : null}
                </FormAlert>
              ) : null}

              <form onSubmit={onPreview} noValidate className="mt-4 space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField
                    id="checkout-name"
                    label="Recipient name"
                    error={errors.name?.message}
                  >
                    <Input
                      id="checkout-name"
                      autoComplete="name"
                      placeholder="e.g. Ayesha Rahman"
                      aria-invalid={Boolean(errors.name)}
                      aria-describedby={errors.name ? "checkout-name-error" : undefined}
                      {...register("name")}
                    />
                  </FormField>

                  <FormField
                    id="checkout-phone"
                    label="Contact number"
                    error={errors.phone?.message}
                  >
                    <Input
                      id="checkout-phone"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      placeholder="+880 17XX-XXXXXX"
                      aria-invalid={Boolean(errors.phone)}
                      aria-describedby={errors.phone ? "checkout-phone-error" : undefined}
                      {...register("phone")}
                    />
                  </FormField>
                </div>

                <FormField
                  id="checkout-address"
                  label="Full delivery address"
                  error={errors.address?.message}
                >
                  <Textarea
                    id="checkout-address"
                    autoComplete="street-address"
                    placeholder="House, road, block, apartment and landmark"
                    aria-invalid={Boolean(errors.address)}
                    aria-describedby={errors.address ? "checkout-address-error" : undefined}
                    {...register("address")}
                  />
                </FormField>

                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField
                    id="checkout-city"
                    label="City"
                    optional
                    error={errors.city?.message}
                  >
                    <Input
                      id="checkout-city"
                      autoComplete="address-level2"
                      placeholder="Dhaka"
                      aria-invalid={Boolean(errors.city)}
                      aria-describedby={errors.city ? "checkout-city-error" : undefined}
                      {...register("city")}
                    />
                  </FormField>

                  <FormField
                    id="checkout-note"
                    label="Delivery note"
                    optional
                    error={errors.note?.message}
                  >
                    <Input
                      id="checkout-note"
                      placeholder="e.g. Call before arriving"
                      aria-invalid={Boolean(errors.note)}
                      aria-describedby={errors.note ? "checkout-note-error" : undefined}
                      {...register("note")}
                    />
                  </FormField>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Button
                    type="submit"
                    size="lg"
                    loading={previewPending}
                    disabled={hasUnavailable}
                  >
                    {previewPending ? null : <ArrowRight aria-hidden="true" />}
                    Continue to review
                  </Button>
                  <Button asChild variant="secondary" size="lg">
                    <Link href="/cart">
                      <ArrowLeft aria-hidden="true" />
                      Back to cart
                    </Link>
                  </Button>
                </div>
              </form>
            </section>
          </div>

          <SummarySidebar
            summary={cartSummary}
            note="Totals shown here come from the server cart. They are confirmed again when you review and place the order."
          >
            <Button asChild variant="ghost" size="sm" className="w-full">
              <Link href="/cart">Edit cart</Link>
            </Button>
          </SummarySidebar>
        </div>
      ) : null}

      {step === "review" && preview ? (
        <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <div className="min-w-0 space-y-6">
            {placeError ? (
              <FormAlert tone="error">
                <p>{placeError.message}</p>
                {placeError.code === "CART_EMPTY" ? (
                  <p className="mt-2">
                    <Link
                      href="/shop"
                      className="font-semibold text-forest underline underline-offset-4"
                    >
                      Browse products
                    </Link>
                  </p>
                ) : placeError.code === "CART_ITEMS_UNAVAILABLE" ? (
                  <p className="mt-2">
                    <Link
                      href="/cart"
                      className="font-semibold text-forest underline underline-offset-4"
                    >
                      Review cart
                    </Link>
                  </p>
                ) : placeError.code === "PAYMENT_NOT_CONFIGURED" ? (
                  <p className="mt-2">
                    Choose <span className="font-semibold">Cash on delivery</span> below to place
                    your order.
                  </p>
                ) : null}
              </FormAlert>
            ) : null}

            <section className="rounded-2xl border border-line bg-paper p-5 shadow-soft sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 size-5 shrink-0 text-leaf-deep" aria-hidden="true" />
                  <div>
                    <h2 className="text-lg font-bold tracking-[-0.02em] text-forest">
                      Delivery address
                    </h2>
                    <div className="mt-1.5 space-y-0.5 text-sm leading-relaxed text-muted">
                      <p className="font-semibold text-forest">{preview.deliveryAddress.name}</p>
                      <p>{preview.deliveryAddress.phone}</p>
                      <p>{preview.deliveryAddress.address}</p>
                      {preview.deliveryAddress.city ||
                      preview.deliveryAddress.note ? (
                        <p>
                          {[preview.deliveryAddress.city, preview.deliveryAddress.note]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      ) : null}
                    </div>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={placing || redirecting}
                  onClick={() => {
                    setPreview(null);
                    setPlaceError(null);
                    setStep("address");
                  }}
                >
                  Edit address
                </Button>
              </div>
            </section>

            <section aria-labelledby="review-items-heading" className="space-y-4">
              <h2 id="review-items-heading" className="text-lg font-bold tracking-[-0.02em] text-forest">
                Items in this order
              </h2>
              {preview.groups.map((group) => (
                <ReviewGroupCard
                  key={group.store?.id ?? JSON.stringify(group.items.map((item) => item.productId))}
                  group={group}
                />
              ))}
            </section>

            <section className="rounded-2xl border border-line bg-paper p-5 shadow-soft sm:p-6">
              <h2 className="flex items-center gap-2 text-lg font-bold tracking-[-0.02em] text-forest">
                <CreditCard className="size-5 text-leaf-deep" aria-hidden="true" />
                Payment method
              </h2>
              <fieldset className="mt-4 space-y-3" disabled={placing || redirecting}>
                <legend className="sr-only">Choose a payment method</legend>

                <label
                  className={cn(
                    "flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-gold",
                    paymentMethod === "cod"
                      ? "border-forest bg-leaf-soft/60"
                      : "border-line-strong bg-cream/40 hover:border-forest/30",
                  )}
                >
                  <input
                    type="radio"
                    name="payment-method"
                    value="cod"
                    checked={paymentMethod === "cod"}
                    onChange={() => setPaymentMethod("cod")}
                    className="mt-0.5 size-4 accent-forest"
                  />
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-paper text-forest shadow-soft">
                    <Wallet className="size-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-bold text-forest">
                      Cash on delivery
                    </span>
                    <span className="mt-0.5 block text-xs leading-relaxed text-muted">
                      Pay in cash to the delivery rider when your groceries arrive.
                    </span>
                  </span>
                </label>

                <label
                  className={cn(
                    "flex items-start gap-3 rounded-xl border p-4 transition-colors",
                    !sslConfigured
                      ? "cursor-not-allowed border-line bg-cream/40 opacity-75"
                      : paymentMethod === "sslcommerz"
                        ? "cursor-pointer border-forest bg-leaf-soft/60 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-gold"
                        : "cursor-pointer border-line-strong bg-cream/40 hover:border-forest/30 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-gold",
                  )}
                >
                  <input
                    type="radio"
                    name="payment-method"
                    value="sslcommerz"
                    checked={paymentMethod === "sslcommerz"}
                    disabled={!sslConfigured}
                    aria-describedby={!sslConfigured ? "sslcommerz-unavailable-note" : undefined}
                    onChange={() => setPaymentMethod("sslcommerz")}
                    className="mt-0.5 size-4 accent-forest"
                  />
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-paper text-forest shadow-soft">
                    <CreditCard className="size-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-forest">
                        Online payment (SSLCommerz)
                      </span>
                      {!sslConfigured ? <Badge variant="muted">Not configured</Badge> : null}
                    </span>
                    <span className="mt-0.5 block text-xs leading-relaxed text-muted">
                      Pay securely with card, mobile banking or internet banking through
                      SSLCommerz, then return here for your confirmation.
                    </span>
                    {!sslConfigured ? (
                      <span
                        id="sslcommerz-unavailable-note"
                        className="mt-2 block text-xs font-semibold leading-relaxed text-warning"
                      >
                        Online payment isn&apos;t configured on this server yet. Choose cash on
                        delivery to place your order.
                      </span>
                    ) : null}
                  </span>
                </label>
              </fieldset>
            </section>

            <div className="flex flex-wrap items-center gap-3">
              <Button
                type="button"
                size="lg"
                loading={placing || redirecting}
                disabled={placing || redirecting}
                onClick={() => void handlePlaceOrder()}
              >
                {placing || redirecting ? null : <CircleCheck aria-hidden="true" />}
                Place order · {formatBDT(preview.summary.total)}
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="lg"
                disabled={placing || redirecting}
                onClick={() => {
                  setPreview(null);
                  setPlaceError(null);
                  setStep("address");
                }}
              >
                <ArrowLeft aria-hidden="true" />
                Back to delivery details
              </Button>
            </div>
          </div>

          <SummarySidebar
            summary={preview.summary}
            note={
              paymentMethod === "sslcommerz"
                ? "You'll be redirected to SSLCommerz to pay securely. Your order is confirmed only after the server verifies the payment."
                : "Pay in cash when your order arrives. Stock is reserved only when you place the order."
            }
          >
            <Button asChild variant="ghost" size="sm" className="w-full">
              <Link href="/cart">Edit cart</Link>
            </Button>
          </SummarySidebar>
        </div>
      ) : null}

      {step === "review" && !preview ? (
        <div className="mt-6 rounded-2xl border border-line bg-paper p-6 text-center shadow-soft">
          <p className="text-sm text-muted">Your delivery details need to be confirmed again.</p>
          <Button type="button" className="mt-4" onClick={() => setStep("address")}>
            Back to delivery details
          </Button>
        </div>
      ) : null}

      <div className="mt-8 flex items-center gap-2 text-xs leading-relaxed text-muted">
        <Truck className="size-4 shrink-0 text-leaf-deep" aria-hidden="true" />
        <span>
          Delivery fees are calculated per store by the server. Orders from multiple stores are
          grouped into one checkout and one payment.
        </span>
      </div>
    </CheckoutShell>
  );
}
