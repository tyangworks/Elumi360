import type { ResolvedEnvironment } from "./env/types";

// The current Vercel domain is a test site even on Vercel's production branch.
export function isTestCatalog({
  environment,
  baseUrl,
}: Pick<ResolvedEnvironment, "environment" | "baseUrl">) {
  return (
    environment !== "production" || baseUrl.hostname.endsWith(".vercel.app")
  );
}
