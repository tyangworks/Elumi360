import { z } from "zod";

import {
  environmentConfigErrorFromZod,
  invalidEnvironmentConfig,
} from "./errors";
import { parseRawEnvironment, type ParsedEnvironment } from "./schema";
import type { ElumiEnvironment, LogLevel, RawEnvironment } from "./types";

function parseInput(input: RawEnvironment): ParsedEnvironment {
  try {
    return parseRawEnvironment(input);
  } catch (error) {
    if (error instanceof z.ZodError) {
      throw environmentConfigErrorFromZod(error);
    }

    throw error;
  }
}

export function resolveEnvironment(input: RawEnvironment): ElumiEnvironment {
  const parsed = parseInput(input);

  if (parsed.ELUMI_ENV) {
    return parsed.ELUMI_ENV;
  }

  if (parsed.VERCEL_ENV === "production") {
    return "production";
  }

  if (parsed.VERCEL_ENV === "preview") {
    return "preview";
  }

  if (parsed.VERCEL_ENV === "development") {
    return "local";
  }

  if (parsed.NODE_ENV === "test") {
    return "test";
  }

  return "local";
}

function resolvePort(parsed: ParsedEnvironment): number {
  const port = parsed.PORT ?? "3000";

  if (!/^\d+$/.test(port)) {
    throw invalidEnvironmentConfig(
      "PORT",
      "must be an integer between 1 and 65535",
    );
  }

  const numericPort = Number(port);
  if (
    !Number.isInteger(numericPort) ||
    numericPort < 1 ||
    numericPort > 65535
  ) {
    throw invalidEnvironmentConfig(
      "PORT",
      "must be an integer between 1 and 65535",
    );
  }

  return numericPort;
}

function resolveVercelUrl(
  value: string,
  field: "VERCEL_URL" | "VERCEL_PROJECT_PRODUCTION_URL",
): URL {
  const hostname = value.trim();
  const candidate = /^https?:\/\//i.test(hostname)
    ? hostname
    : `https://${hostname}`;

  try {
    const url = new URL(candidate);
    if (url.protocol !== "https:" || !url.hostname) {
      throw new Error("invalid protocol or hostname");
    }

    return new URL(url.origin);
  } catch {
    throw invalidEnvironmentConfig(
      field,
      "must be a valid Vercel hostname or absolute https URL",
    );
  }
}

export function resolveBaseUrl(input: RawEnvironment): URL {
  const parsed = parseInput(input);

  if (parsed.APP_BASE_URL) {
    return new URL(parsed.APP_BASE_URL);
  }

  const vercelValue =
    parsed.VERCEL_ENV === "production"
      ? (parsed.VERCEL_PROJECT_PRODUCTION_URL ?? parsed.VERCEL_URL)
      : (parsed.VERCEL_URL ?? parsed.VERCEL_PROJECT_PRODUCTION_URL);

  if (vercelValue) {
    const field =
      parsed.VERCEL_ENV === "production" && parsed.VERCEL_PROJECT_PRODUCTION_URL
        ? "VERCEL_PROJECT_PRODUCTION_URL"
        : "VERCEL_URL";
    return resolveVercelUrl(vercelValue, field);
  }

  return new URL(`http://localhost:${resolvePort(parsed)}`);
}

export function resolveLogLevel(input: RawEnvironment): LogLevel {
  const parsed = parseInput(input);
  return parsed.LOG_LEVEL ?? "info";
}

export function resolveGoogleOAuthEnabled(input: RawEnvironment): boolean {
  const parsed = parseInput(input);
  return parsed.GOOGLE_OAUTH_ENABLED === "true";
}

export function resolveEnvironmentConfig(input: RawEnvironment): Readonly<{
  environment: ElumiEnvironment;
  baseUrl: URL;
  logLevel: LogLevel;
  googleOAuthEnabled: boolean;
  runtimeId?: string;
  stripeSecretKey?: string;
  stripeWebhookSecret?: string;
}> {
  const parsed = parseInput(input);
  return Object.freeze({
    environment: resolveEnvironment(input),
    baseUrl: resolveBaseUrl(input),
    logLevel: resolveLogLevel(input),
    googleOAuthEnabled: resolveGoogleOAuthEnabled(input),
    runtimeId: parsed.ELUMI_RUNTIME_ID,
    stripeSecretKey: parsed.STRIPE_SECRET_KEY,
    stripeWebhookSecret: parsed.STRIPE_WEBHOOK_SECRET,
  });
}
