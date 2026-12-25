export const elumiEnvironments = [
  "local",
  "test",
  "preview",
  "staging",
  "production",
] as const;

export type ElumiEnvironment = (typeof elumiEnvironments)[number];

export const logLevels = ["debug", "info", "warn", "error"] as const;

export type LogLevel = (typeof logLevels)[number];

export type RawEnvironment = {
  ELUMI_ENV?: string;
  APP_BASE_URL?: string;
  LOG_LEVEL?: string;
  GOOGLE_OAUTH_ENABLED?: string;
  ELUMI_RUNTIME_ID?: string;
  NODE_ENV?: string;
  PORT?: string;
  VERCEL_ENV?: string;
  VERCEL_URL?: string;
  VERCEL_PROJECT_PRODUCTION_URL?: string;
  STRIPE_SECRET_KEY?: string;
  STRIPE_WEBHOOK_SECRET?: string;
};

export type ResolvedEnvironment = Readonly<{
  environment: ElumiEnvironment;
  baseUrl: URL;
  logLevel: LogLevel;
  googleOAuthEnabled: boolean;
  runtimeId?: string;
  stripeSecretKey?: string;
  stripeWebhookSecret?: string;
}>;
