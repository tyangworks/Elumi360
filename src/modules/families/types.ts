import { z } from "zod";

export type FamilyChild = Readonly<{
  id: string;
  profile_id: string;
  display_name: string;
  birth_year: number | null;
  allergies_notes: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  created_at: string;
  updated_at: string;
}>;

export type FamilyFavorite = Readonly<{
  id: string;
  profile_id: string;
  provider_id: string;
  program_id: string | null;
  created_at: string;
  provider_name?: string;
  provider_slug?: string;
}>;

export const familyChildSchema = z.object({
  display_name: z.string().trim().min(1).max(80),
  birth_year: z
    .string()
    .trim()
    .optional()
    .transform((v) => {
      if (!v) return null;
      const n = Number(v);
      return Number.isInteger(n) && n >= 1990 && n <= 2035 ? n : undefined;
    })
    .refine((v) => v !== undefined, "Invalid birth year"),
  allergies_notes: z
    .string()
    .trim()
    .max(500)
    .optional()
    .transform((v) => v || null),
  emergency_contact_name: z
    .string()
    .trim()
    .max(100)
    .optional()
    .transform((v) => v || null),
  emergency_contact_phone: z
    .string()
    .trim()
    .max(40)
    .optional()
    .transform((v) => v || null),
});

export type FamilyChildInput = z.infer<typeof familyChildSchema>;
