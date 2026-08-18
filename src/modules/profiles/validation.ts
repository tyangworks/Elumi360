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

export const profileUpdateSchema = z
  .object({
    displayName: displayNameSchema,
  })
  .strict();

export type ProfileUpdatePayload = z.input<typeof profileUpdateSchema>;
export type ParsedProfileUpdate = z.output<typeof profileUpdateSchema>;

export function parseProfileUpdatePayload(payload: unknown) {
  return profileUpdateSchema.safeParse(payload);
}
