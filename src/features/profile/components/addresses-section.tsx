"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { MapPin, Pencil, Plus, Star, Trash2 } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { FormAlert } from "@/components/shared/form-alert";
import { FormField } from "@/components/shared/form-field";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useUpdateAddresses } from "@/features/profile/use-profile";
import { apiErrorMessage } from "@/lib/auth-errors";
import {
  profileAddressSchema,
  type ProfileAddressFormValues,
} from "@/lib/validation";
import {
  MAX_SAVED_ADDRESSES,
  type ProfileAddress,
  type SavedAddressInput,
  type UserProfile,
} from "@/types/profile";

type EditorState = { mode: "new" } | { mode: "edit"; index: number } | null;

function addressToInput(address: ProfileAddress): SavedAddressInput {
  return {
    label: address.label,
    recipient: address.recipient,
    phone: address.phone,
    address: address.address,
    ...(address.area ? { area: address.area } : {}),
    city: address.city,
    ...(address.postcode ? { postcode: address.postcode } : {}),
    isDefault: address.isDefault,
  };
}

function formValuesToInput(values: ProfileAddressFormValues): SavedAddressInput {
  const area = values.area.trim();
  const postcode = values.postcode.trim();
  return {
    label: values.label.trim(),
    recipient: values.recipient.trim(),
    phone: values.phone.trim(),
    address: values.address.trim(),
    ...(area ? { area } : {}),
    city: values.city.trim(),
    ...(postcode ? { postcode } : {}),
    isDefault: values.isDefault,
  };
}

function newAddressDefaults(profile: UserProfile): ProfileAddressFormValues {
  return {
    label: "Home",
    recipient: profile.name,
    phone: profile.phone ?? "",
    address: "",
    area: "",
    city: "Dhaka",
    postcode: "",
    isDefault: profile.addresses.length === 0,
  };
}

function editAddressDefaults(address: ProfileAddress): ProfileAddressFormValues {
  return {
    label: address.label,
    recipient: address.recipient,
    phone: address.phone,
    address: address.address,
    area: address.area ?? "",
    city: address.city,
    postcode: address.postcode ?? "",
    isDefault: address.isDefault,
  };
}

function AddressForm({
  defaultValues,
  title,
  submitLabel,
  pending,
  error,
  onCancel,
  onSubmit,
}: {
  defaultValues: ProfileAddressFormValues;
  title: string;
  submitLabel: string;
  pending: boolean;
  error: string | null;
  onCancel: () => void;
  onSubmit: (values: ProfileAddressFormValues) => Promise<void>;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ProfileAddressFormValues>({
    resolver: zodResolver(profileAddressSchema),
    defaultValues,
  });

  const busy = pending || isSubmitting;

  return (
    <div className="rounded-2xl border border-forest/20 bg-cream/45 p-4 sm:p-5">
      <h3 className="text-base font-bold tracking-[-0.015em] text-forest">{title}</h3>
      {error ? (
        <FormAlert tone="error" className="mt-3">
          {error}
        </FormAlert>
      ) : null}

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-4 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField id="address-label" label="Label" error={errors.label?.message}>
            <Input
              id="address-label"
              placeholder="e.g. Home, Office"
              aria-invalid={Boolean(errors.label)}
              aria-describedby={errors.label ? "address-label-error" : undefined}
              {...register("label")}
            />
          </FormField>

          <FormField id="address-recipient" label="Recipient name" error={errors.recipient?.message}>
            <Input
              id="address-recipient"
              autoComplete="name"
              placeholder="Who receives the order?"
              aria-invalid={Boolean(errors.recipient)}
              aria-describedby={errors.recipient ? "address-recipient-error" : undefined}
              {...register("recipient")}
            />
          </FormField>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField id="address-phone" label="Phone number" error={errors.phone?.message}>
            <Input
              id="address-phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="+880 17XX-XXXXXX"
              aria-invalid={Boolean(errors.phone)}
              aria-describedby={errors.phone ? "address-phone-error" : undefined}
              {...register("phone")}
            />
          </FormField>

          <FormField id="address-city" label="City" error={errors.city?.message}>
            <Input
              id="address-city"
              autoComplete="address-level2"
              placeholder="Dhaka"
              aria-invalid={Boolean(errors.city)}
              aria-describedby={errors.city ? "address-city-error" : undefined}
              {...register("city")}
            />
          </FormField>
        </div>

        <FormField id="address-street" label="Full address" error={errors.address?.message}>
          <Textarea
            id="address-street"
            autoComplete="street-address"
            placeholder="House, road, block, apartment and landmark"
            className="min-h-20"
            aria-invalid={Boolean(errors.address)}
            aria-describedby={errors.address ? "address-street-error" : undefined}
            {...register("address")}
          />
        </FormField>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField id="address-area" label="Area" optional error={errors.area?.message}>
            <Input
              id="address-area"
              placeholder="e.g. Dhanmondi"
              aria-invalid={Boolean(errors.area)}
              aria-describedby={errors.area ? "address-area-error" : undefined}
              {...register("area")}
            />
          </FormField>

          <FormField id="address-postcode" label="Postcode" optional error={errors.postcode?.message}>
            <Input
              id="address-postcode"
              inputMode="numeric"
              placeholder="e.g. 1205"
              aria-invalid={Boolean(errors.postcode)}
              aria-describedby={errors.postcode ? "address-postcode-error" : undefined}
              {...register("postcode")}
            />
          </FormField>
        </div>

        <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-line-strong bg-paper p-3 text-sm has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-gold">
          <input
            type="checkbox"
            className="mt-0.5 size-4 accent-forest"
            {...register("isDefault")}
          />
          <span>
            <span className="block font-semibold text-forest">Set as default address</span>
            <span className="mt-0.5 block text-xs leading-relaxed text-muted">
              The default address is pre-filled when you check out. Only one address can be the
              default.
            </span>
          </span>
        </label>

        <div className="flex flex-wrap gap-2">
          <Button type="submit" size="sm" loading={busy}>
            {busy ? null : <Plus aria-hidden="true" />}
            {submitLabel}
          </Button>
          <Button type="button" variant="secondary" size="sm" disabled={busy} onClick={onCancel}>
            Cancel
          </Button>
        </div>
      </form>
    </div>
  );
}

/** Saved delivery addresses CRUD: up to five addresses with exactly one default. */
export function AddressesSection({ profile }: { profile: UserProfile }) {
  const updateAddresses = useUpdateAddresses();
  const [editor, setEditor] = useState<EditorState>(null);
  const [removingIndex, setRemovingIndex] = useState<number | null>(null);
  const [sectionError, setSectionError] = useState<string | null>(null);

  const addresses = profile.addresses;
  const atLimit = addresses.length >= MAX_SAVED_ADDRESSES;
  const pending = updateAddresses.isPending;

  function handleStartAdd() {
    setSectionError(null);
    setRemovingIndex(null);
    if (atLimit) {
      setSectionError(`You can save at most ${MAX_SAVED_ADDRESSES} delivery addresses.`);
      return;
    }
    setEditor({ mode: "new" });
  }

  function handleStartEdit(index: number) {
    setSectionError(null);
    setRemovingIndex(null);
    setEditor({ mode: "edit", index });
  }

  function handleCancelEdit() {
    setEditor(null);
    setSectionError(null);
  }

  async function handleSave(values: ProfileAddressFormValues) {
    setSectionError(null);
    const input = formValuesToInput(values);
    const current = addresses.map(addressToInput);

    if (editor?.mode === "new" && current.length >= MAX_SAVED_ADDRESSES) {
      setSectionError(`You can save at most ${MAX_SAVED_ADDRESSES} delivery addresses.`);
      return;
    }

    let next: SavedAddressInput[];
    let savedIndex: number;
    if (editor?.mode === "edit") {
      savedIndex = editor.index;
      next = current.map((address, index) => (index === savedIndex ? input : address));
    } else {
      savedIndex = current.length;
      next = [...current, input];
    }

    if (next[savedIndex]?.isDefault) {
      next = next.map((address, index) => ({
        ...address,
        isDefault: index === savedIndex,
      }));
    }
    if (next.length > 0 && !next.some((address) => address.isDefault)) {
      next = next.map((address, index) => ({
        ...address,
        isDefault: index === 0,
      }));
    }

    try {
      await updateAddresses.mutateAsync(next);
      setEditor(null);
      setRemovingIndex(null);
      toast.success(
        editor?.mode === "edit" ? "Delivery address updated." : "Delivery address added.",
      );
    } catch (caught) {
      setSectionError(apiErrorMessage(caught));
    }
  }

  async function handleSetDefault(index: number) {
    setSectionError(null);
    const next = addresses.map((address, position) => ({
      ...addressToInput(address),
      isDefault: position === index,
    }));
    try {
      await updateAddresses.mutateAsync(next);
      toast.success("Default address updated.");
    } catch (caught) {
      setSectionError(apiErrorMessage(caught));
    }
  }

  async function handleRemove(index: number) {
    setSectionError(null);
    let next = addresses
      .map(addressToInput)
      .filter((_, position) => position !== index);
    if (next.length > 0 && !next.some((address) => address.isDefault)) {
      next = next.map((address, position) => ({
        ...address,
        isDefault: position === 0,
      }));
    }
    try {
      await updateAddresses.mutateAsync(next);
      setRemovingIndex(null);
      setEditor(null);
      toast.success("Delivery address removed.");
    } catch (caught) {
      setSectionError(apiErrorMessage(caught));
    }
  }

  return (
    <section
      aria-labelledby="profile-addresses-heading"
      className="rounded-2xl border border-line bg-paper p-5 shadow-soft sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2
            id="profile-addresses-heading"
            className="flex items-center gap-2 text-lg font-bold tracking-[-0.02em] text-forest"
          >
            <MapPin className="size-5 text-leaf-deep" aria-hidden="true" />
            Delivery addresses
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-muted">
            Save up to {MAX_SAVED_ADDRESSES} delivery addresses. Your default is pre-filled at
            checkout.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={atLimit ? "gold" : "muted"}>
            {addresses.length} of {MAX_SAVED_ADDRESSES}
          </Badge>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            disabled={pending || editor?.mode === "new"}
            onClick={handleStartAdd}
          >
            <Plus aria-hidden="true" />
            Add address
          </Button>
        </div>
      </div>

      {atLimit ? (
        <p className="mt-3 rounded-xl bg-cream/70 px-3 py-2 text-xs leading-relaxed text-muted">
          You&apos;ve saved the maximum of {MAX_SAVED_ADDRESSES} addresses. Remove one to add
          another.
        </p>
      ) : null}

      {sectionError ? (
        <FormAlert tone="error" className="mt-4">
          {sectionError}
        </FormAlert>
      ) : null}

      {editor ? (
        <div className="mt-4">
          <AddressForm
            key={editor.mode === "edit" ? `edit-${editor.index}` : "new"}
            defaultValues={
              editor.mode === "edit" && addresses[editor.index]
                ? editAddressDefaults(addresses[editor.index]!)
                : newAddressDefaults(profile)
            }
            title={editor.mode === "edit" ? "Edit delivery address" : "Add a delivery address"}
            submitLabel={editor.mode === "edit" ? "Save address" : "Add address"}
            pending={pending}
            error={null}
            onCancel={handleCancelEdit}
            onSubmit={handleSave}
          />
        </div>
      ) : null}

      {addresses.length === 0 && !editor ? (
        <div className="mt-4 rounded-2xl border border-dashed border-line-strong bg-cream/40 px-4 py-8 text-center">
          <p className="text-sm font-bold text-forest">No saved addresses yet.</p>
          <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-muted">
            Add a delivery address now and it will be ready to pick at checkout.
          </p>
          <Button type="button" size="sm" className="mt-4" disabled={pending} onClick={handleStartAdd}>
            <Plus aria-hidden="true" />
            Add your first address
          </Button>
        </div>
      ) : null}

      {addresses.length > 0 ? (
        <ul className="mt-4 space-y-3">
          {addresses.map((address, index) => (
            <li
              key={address.id || `${address.label}-${index}`}
              className="rounded-2xl border border-line bg-cream/35 p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-bold text-forest">{address.label}</p>
                    {address.isDefault ? (
                      <Badge variant="leaf">
                        <Star className="size-3" aria-hidden="true" />
                        Default
                      </Badge>
                    ) : null}
                  </div>
                  <p className="mt-1.5 text-sm text-forest">
                    {address.recipient} · {address.phone}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-muted">
                    {address.address}
                    {address.area ? `, ${address.area}` : ""}, {address.city}
                    {address.postcode ? ` ${address.postcode}` : ""}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {!address.isDefault ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={pending}
                      onClick={() => void handleSetDefault(index)}
                    >
                      <Star aria-hidden="true" />
                      Set as default
                    </Button>
                  ) : null}
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={pending || (editor?.mode === "edit" && editor.index === index)}
                    onClick={() => handleStartEdit(index)}
                    aria-label={`Edit ${address.label} address`}
                  >
                    <Pencil aria-hidden="true" />
                    Edit
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="text-danger hover:bg-danger-soft"
                    disabled={pending}
                    onClick={() => {
                      setEditor(null);
                      setSectionError(null);
                      setRemovingIndex(index);
                    }}
                    aria-label={`Remove ${address.label} address`}
                  >
                    <Trash2 aria-hidden="true" />
                    Remove
                  </Button>
                </div>
              </div>

              {removingIndex === index ? (
                <div className="mt-3 rounded-xl border border-danger/25 bg-danger-soft/45 p-3.5">
                  <p className="text-sm font-semibold text-forest">
                    Remove the {address.label} address?
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-muted">
                    This only removes it from your saved addresses. Existing orders keep their
                    delivery details.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      loading={pending}
                      onClick={() => void handleRemove(index)}
                    >
                      Yes, remove address
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={pending}
                      onClick={() => setRemovingIndex(null)}
                    >
                      Keep address
                    </Button>
                  </div>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
