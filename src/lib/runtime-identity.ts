import type { ElumiEnvironment } from "@/config/env/types";

export type RuntimeIdentity = Readonly<{
  service: "elumi360";
  environment: ElumiEnvironment;
  requestPort: string | null;
  configuredPort: number;
  runtimeId: string | null;
}>;

export function buildRuntimeIdentity(input: {
  url: string;
  environment: ElumiEnvironment;
  configuredPort: number;
  runtimeId?: string;
}): RuntimeIdentity {
  let requestPort: string | null = null;
  try {
    requestPort = new URL(input.url).port || null;
  } catch {
    requestPort = null;
  }

  return Object.freeze({
    service: "elumi360",
    environment: input.environment,
    requestPort,
    configuredPort: input.configuredPort,
    runtimeId: input.runtimeId ?? null,
  });
}
