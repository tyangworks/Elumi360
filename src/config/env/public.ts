import { z } from "zod";

import { supabasePublicConfigErrorFromZod } from "./errors";

const publicSupabaseEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z
    .string()
    .trim()
    .refine(
      (value) => {
        try {
          const url = new URL(value);
          return url.protocol === "http:" || url.protocol === "https:";
        } catch {
          return false;
        }
      },
      { message: "must be a valid absolute http or https URL" },
    ),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z
    .string()
    .trim()
    .min(20, "must be a non-empty public key of sensible length"),
});

export type SupabasePublicConfig = Readonly<{
  url: string;
  publishableKey: string;
}>;

export function getSupabasePublicConfig(): SupabasePublicConfig {
  try {
    const parsed = publicSupabaseEnvSchema.parse({
      NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
        process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    });

    return Object.freeze({
      url: parsed.NEXT_PUBLIC_SUPABASE_URL,
      publishableKey: parsed.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      throw supabasePublicConfigErrorFromZod(error);
    }

    throw error;
  }
}
