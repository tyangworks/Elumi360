import { z } from "zod";

const displayNameSchema = z
  .string()
  .transform((value) => value.trim())
  .refine(
    (value) => value.length <= 80,
    "Display name must be 80 characters or fewer.",
  )
  .refine(
    (value) => !/[\u0000-\u001f\u007f-\u009f]/u.test(value),
    "Display name contains unsupported control characters.",
  )
  .transform((value) => (value === "" ? null : value));

const optionalPhoneSchema = z
  .string()
  .transform((value) => value.trim())
  .refine(
    (value) => value === "" || (value.length >= 3 && value.length <= 40),
    "Enter a phone number between 3 and 40 characters.",
  )
  .refine(
    (value) => value === "" || /^[+0-9(). -]+$/u.test(value),
    "Enter a valid phone number.",
  )
  .transform((value) => (value === "" ? null : value));
const languageSchema = z.enum(["en", "fr", "zh"]);
const timezoneSchema = z
  .string()
  .transform((value) => value.trim())
  .refine((value) => {
    if (value.length === 0 || value.length > 64) return false;
    try {
      new Intl.DateTimeFormat("en", { timeZone: value }).format();
      return true;
    } catch {
      return false;
    }
  }, "Enter a valid timezone.");

const line = (limit = 120) =>
  z
    .string()
    .trim()
    .max(limit)
    .refine((v) => !/[\u0000-\u001f\u007f]/u.test(v))
    .transform((v) => v || null)
    .optional();
const addressSchema = z
  .object({
    address_line1: line(),
    address_line2: line(),
    city: line(),
    region: line(),
    postal_code: line(20),
    country: line(80),
  })
  .strict();
export const profileUpdateSchema = z
  .object({
    displayName: displayNameSchema,
    address: addressSchema.optional(),
    contactPhone: optionalPhoneSchema.optional().default(""),
    preferredLanguage: languageSchema.default("en"),
    timezone: timezoneSchema.default("UTC"),
  })
  .strict();

export type ProfileUpdatePayload = z.input<typeof profileUpdateSchema>;
export type ParsedProfileUpdate = z.output<typeof profileUpdateSchema>;

export function parseProfileUpdatePayload(payload: unknown) {
  return profileUpdateSchema.safeParse(payload);
}
