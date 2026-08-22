import { z } from "zod";

import { environmentConfigErrorFromZod } from "./errors";
import { elumiEnvironments, logLevels, type RawEnvironment } from "./types";

const httpUrlSchema = z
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
  );

export const rawServerEnvSchema = z.object({
  ELUMI_ENV: z.enum(elumiEnvironments).optional(),
  APP_BASE_URL: httpUrlSchema.optional(),
  LOG_LEVEL: z.enum(logLevels).optional(),
  GOOGLE_OAUTH_ENABLED: z.enum(["true", "false"]).optional(),
  NODE_ENV: z.string().optional(),
  PORT: z.string().optional(),
  VERCEL_ENV: z.string().optional(),
  VERCEL_URL: z.string().optional(),
  VERCEL_PROJECT_PRODUCTION_URL: z.string().optional(),
});

export type ParsedEnvironment = z.infer<typeof rawServerEnvSchema>;

export function parseRawEnvironment(input: RawEnvironment): ParsedEnvironment {
  try {
    return rawServerEnvSchema.parse(input);
  } catch (error) {
    if (error instanceof z.ZodError) {
      throw environmentConfigErrorFromZod(error);
    }

    throw error;
  }
}
