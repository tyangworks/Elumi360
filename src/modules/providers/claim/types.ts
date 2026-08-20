import type { Database } from "@/types/database.types";

export type ProviderClaimRequest =
  Database["public"]["Tables"]["provider_claim_requests"]["Row"];
export type ProviderClaimRequestStatus =
  Database["public"]["Enums"]["provider_claim_request_status"];

export type ProviderClaimActionState = Readonly<{
  status:
    | "idle"
    | "success"
    | "duplicate"
    | "unauthenticated"
    | "invalid"
    | "unavailable"
    | "error";
  message?: string;
}>;

export type CurrentProviderClaimsResult = Readonly<{
  claims: readonly ProviderClaimRequest[];
  error: boolean;
}>;

export const idleProviderClaimState: ProviderClaimActionState = {
  status: "idle",
};

export function parseProviderClaimProviderId(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const id = value.trim();
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu.test(
    id,
  )
    ? id
    : null;
}
