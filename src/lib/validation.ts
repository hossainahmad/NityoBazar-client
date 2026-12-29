import { z } from "zod";

export const PASSWORD_MAX_LENGTH = 72;

export const emailSchema = z
  .string()
  .trim()
  .min(1, "Email is required.")
  .max(254, "Email must be at most 254 characters.")
  .pipe(z.email("Enter a valid email address."))
  .transform((value) => value.toLowerCase());

export const passwordSchema = z
  .string()
  .min(6, "Password must be at least 6 characters long.")
  .max(PASSWORD_MAX_LENGTH, "Password must be at most 72 characters long.")
  .regex(/[A-Z]/, "Password must contain at least one uppercase letter.")
  .regex(/[a-z]/, "Password must contain at least one lowercase letter.");

export const phoneSchema = z
  .string()
  .trim()
  .min(6, "Enter a valid phone number.")
  .max(20, "Phone number must be at most 20 characters.")
  .regex(/^[+0-9][0-9\s-]{5,19}$/, "Enter a valid phone number.");

export const optionalPhotoUrlSchema = z
  .string()
  .trim()
  .max(500, "Photo URL must be at most 500 characters.")
  .refine((value) => {
    if (value === "") return true;
    try {
      const url = new URL(value);
      return url.protocol === "http:" || url.protocol === "https:";
    } catch {
      return false;
    }
  }, "Enter a valid http(s) photo URL.");

/** Optional profile phone: blank is allowed (clears the saved phone), otherwise matches server rules. */
export const optionalPhoneSchema = z
  .string()
  .trim()
  .max(20, "Phone number must be at most 20 characters.")
  .refine(
    (value) => value === "" || /^[+0-9][0-9\s-]{5,19}$/.test(value),
    "Enter a valid phone number.",
  );

export const deliveryAddressSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Recipient name must be at least 2 characters.")
    .max(80, "Recipient name must be at most 80 characters."),
  phone: z
    .string()
    .trim()
    .min(6, "Enter a valid contact number.")
    .max(20, "Contact number must be at most 20 characters.")
    .regex(/^[+0-9][0-9\s-]{5,19}$/, "Enter a valid contact number."),
  address: z
    .string()
    .trim()
    .min(5, "Delivery address must be at least 5 characters.")
    .max(300, "Delivery address must be at most 300 characters."),
  city: z.string().trim().max(80, "City must be at most 80 characters."),
  note: z.string().trim().max(300, "Delivery note must be at most 300 characters."),
});

export type DeliveryAddressFormValues = z.infer<typeof deliveryAddressSchema>;

export const profileAddressSchema = z.object({
  label: z.string().trim().min(1, "Label is required.").max(40, "Label is too long."),
  recipient: z
    .string()
    .trim()
    .min(2, "Recipient name must be at least 2 characters.")
    .max(80, "Recipient name is too long."),
  phone: phoneSchema,
  address: z
    .string()
    .trim()
    .min(5, "Address must be at least 5 characters.")
    .max(300, "Address is too long."),
  area: z.string().trim().max(80, "Area must be at most 80 characters."),
  city: z.string().trim().min(1, "City is required.").max(80, "City is too long."),
  postcode: z.string().trim().max(10, "Postcode must be at most 10 characters."),
  isDefault: z.boolean(),
});

export type ProfileAddressFormValues = z.infer<typeof profileAddressSchema>;
