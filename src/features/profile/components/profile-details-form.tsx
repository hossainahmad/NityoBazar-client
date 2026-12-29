"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ImageUp, Save, UserRound } from "lucide-react";
import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { FormAlert } from "@/components/shared/form-alert";
import { FormField } from "@/components/shared/form-field";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useUpdateProfile } from "@/features/profile/use-profile";
import { ApiError, browserUploadImage } from "@/lib/api";
import { apiErrorMessage } from "@/lib/auth-errors";
import {
  optionalPhoneSchema,
  optionalPhotoUrlSchema,
} from "@/lib/validation";
import type { UserProfile } from "@/types/profile";

const profileDetailsSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters.")
    .max(80, "Name must be at most 80 characters."),
  phone: optionalPhoneSchema,
  photoUrl: optionalPhotoUrlSchema,
});

type ProfileDetailsValues = z.infer<typeof profileDetailsSchema>;

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "NB";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0]}${parts[parts.length - 1]![0]}`.toUpperCase();
}

function valuesFromProfile(profile: UserProfile): ProfileDetailsValues {
  return {
    name: profile.name,
    phone: profile.phone ?? "",
    photoUrl: profile.photoUrl ?? "",
  };
}

/** Profile details form: name, phone, photo URL and avatar image upload. */
export function ProfileDetailsForm({ profile }: { profile: UserProfile }) {
  const updateProfile = useUpdateProfile();
  const [formError, setFormError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<{ message: string; code?: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ProfileDetailsValues>({
    resolver: zodResolver(profileDetailsSchema),
    defaultValues: valuesFromProfile(profile),
  });

  const photoPreview = watch("photoUrl")?.trim();
  const namePreview = watch("name")?.trim() || profile.name;
  const busy = isSubmitting || updateProfile.isPending;

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    setSaved(false);
    try {
      const updated = await updateProfile.mutateAsync({
        name: values.name.trim(),
        phone: values.phone.trim() === "" ? null : values.phone.trim(),
        photoUrl: values.photoUrl.trim() === "" ? null : values.photoUrl.trim(),
      });
      reset(valuesFromProfile(updated));
      setUploadError(null);
      setSaved(true);
      toast.success("Profile updated.");
    } catch (caught) {
      setFormError(apiErrorMessage(caught));
    }
  });

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setUploadError(null);
    if (!file.type.startsWith("image/")) {
      setUploadError({ message: "Choose an image file (JPG, PNG or WebP)." });
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setUploadError({ message: "Photo must be 5 MB or smaller." });
      return;
    }

    setUploading(true);
    try {
      const result = await browserUploadImage(file, "avatars");
      setValue("photoUrl", result.url, { shouldDirty: true, shouldValidate: true });
      setSaved(false);
      toast.success("Photo uploaded. Save changes to apply it.");
    } catch (caught) {
      const code = caught instanceof ApiError ? caught.code : undefined;
      setUploadError({ message: apiErrorMessage(caught), code });
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  return (
    <section
      aria-labelledby="profile-details-heading"
      className="rounded-2xl border border-line bg-paper p-5 shadow-soft sm:p-6"
    >
      <h2
        id="profile-details-heading"
        className="flex items-center gap-2 text-lg font-bold tracking-[-0.02em] text-forest"
      >
        <UserRound className="size-5 text-leaf-deep" aria-hidden="true" />
        Profile details
      </h2>
      <p className="mt-1 text-sm leading-relaxed text-muted">
        Update the name, contact number and photo shown on your NityoBazar account.
      </p>

      {formError ? (
        <FormAlert tone="error" className="mt-4">
          {formError}
        </FormAlert>
      ) : null}
      {saved ? (
        <FormAlert tone="success" className="mt-4">
          Profile updated.
        </FormAlert>
      ) : null}

      <form onSubmit={onSubmit} noValidate className="mt-5 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField id="profile-name" label="Full name" error={errors.name?.message}>
            <Input
              id="profile-name"
              autoComplete="name"
              placeholder="e.g. Ayesha Rahman"
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? "profile-name-error" : undefined}
              {...register("name")}
            />
          </FormField>

          <FormField id="profile-phone" label="Phone number" optional error={errors.phone?.message}>
            <Input
              id="profile-phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="+880 17XX-XXXXXX"
              aria-invalid={Boolean(errors.phone)}
              aria-describedby={errors.phone ? "profile-phone-error" : undefined}
              {...register("phone")}
            />
          </FormField>
        </div>

        <FormField
          id="profile-photo-url"
          label="Photo URL"
          optional
          hint="http(s) image link"
          error={errors.photoUrl?.message}
        >
          <Input
            id="profile-photo-url"
            type="url"
            inputMode="url"
            placeholder="https://example.com/avatar.jpg"
            aria-invalid={Boolean(errors.photoUrl)}
            aria-describedby={errors.photoUrl ? "profile-photo-url-error" : "profile-photo-upload-hint"}
            {...register("photoUrl")}
          />
        </FormField>

        <div className="rounded-2xl border border-line bg-cream/45 p-4">
          <div className="flex flex-wrap items-center gap-4">
            <Avatar className="size-16 rounded-2xl">
              {photoPreview ? <AvatarImage src={photoPreview} alt="" /> : null}
              <AvatarFallback className="rounded-2xl text-base">
                {initials(namePreview)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1 space-y-1.5">
              <p className="text-sm font-bold text-forest">Profile photo</p>
              <p id="profile-photo-upload-hint" className="text-xs leading-relaxed text-muted">
                Paste an image URL above, or upload a JPG, PNG or WebP file up to 5 MB. Save
                changes after uploading to apply the photo.
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <input
                  ref={fileInputRef}
                  id="profile-photo-upload"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(event) => void handleFileChange(event)}
                  disabled={uploading || busy}
                  aria-label="Upload profile photo"
                  aria-describedby="profile-photo-upload-hint"
                  className="block max-w-full text-xs text-muted file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-forest file:px-3 file:py-2 file:text-xs file:font-semibold file:text-cream disabled:opacity-60"
                />
                {uploading ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-forest" role="status">
                    <ImageUp className="size-4 animate-pulse" aria-hidden="true" />
                    Uploading…
                  </span>
                ) : null}
              </div>
            </div>
          </div>

          {uploadError ? (
            <FormAlert
              tone={uploadError.code === "UPLOAD_NOT_CONFIGURED" ? "warning" : "error"}
              className="mt-3"
            >
              {uploadError.message}
            </FormAlert>
          ) : null}
        </div>

        <Button type="submit" loading={busy} disabled={uploading}>
          {busy ? null : <Save aria-hidden="true" />}
          Save changes
        </Button>
      </form>
    </section>
  );
}
