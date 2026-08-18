import { z } from "zod";

type EnvironmentIssue = Readonly<{
  field: string;
  message: string;
}>;

export class EnvironmentConfigError extends Error {
  constructor(issues: readonly EnvironmentIssue[]) {
    super(
      [
        "Invalid environment configuration:",
        ...issues.map((issue) => `- ${issue.field}: ${issue.message}`),
      ].join("\n"),
    );
    this.name = "EnvironmentConfigError";
  }
}

export function environmentConfigErrorFromZod(
  error: z.ZodError,
): EnvironmentConfigError {
  return new EnvironmentConfigError(
    error.issues.map((issue) => ({
      field: issue.path.length > 0 ? issue.path.join(".") : "environment",
      message: issue.message,
    })),
  );
}

export function invalidEnvironmentConfig(
  field: string,
  message: string,
): EnvironmentConfigError {
  return new EnvironmentConfigError([{ field, message }]);
}

export class SupabasePublicConfigError extends Error {
  constructor(issues: readonly EnvironmentIssue[]) {
    super(
      [
        "Invalid Supabase public configuration:",
        ...issues.map((issue) => `- ${issue.field}: ${issue.message}`),
      ].join("\n"),
    );
    this.name = "SupabasePublicConfigError";
  }
}

export function supabasePublicConfigErrorFromZod(
  error: z.ZodError,
): SupabasePublicConfigError {
  return new SupabasePublicConfigError(
    error.issues.map((issue) => ({
      field: issue.path.length > 0 ? issue.path.join(".") : "configuration",
      message: issue.message,
    })),
  );
}
