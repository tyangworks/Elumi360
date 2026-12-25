import "server-only";

import { resolveEnvironmentConfig } from "./resolve";
import type { RawEnvironment } from "./types";

const rawEnvironment: RawEnvironment = {
  ELUMI_ENV: process.env.ELUMI_ENV,
  APP_BASE_URL: process.env.APP_BASE_URL,
  LOG_LEVEL: process.env.LOG_LEVEL,
  GOOGLE_OAUTH_ENABLED: process.env.GOOGLE_OAUTH_ENABLED,
  ELUMI_RUNTIME_ID: process.env.ELUMI_RUNTIME_ID,
  NODE_ENV: process.env.NODE_ENV,
  PORT: process.env.PORT,
  VERCEL_ENV: process.env.VERCEL_ENV,
  VERCEL_URL: process.env.VERCEL_URL,
  VERCEL_PROJECT_PRODUCTION_URL: process.env.VERCEL_PROJECT_PRODUCTION_URL,
  STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY,
  STRIPE_WEBHOOK_SECRET: process.env.STRIPE_WEBHOOK_SECRET,
};

export const serverEnv = Object.freeze(
  resolveEnvironmentConfig(rawEnvironment),
);
