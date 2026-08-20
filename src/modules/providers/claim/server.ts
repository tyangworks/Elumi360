import "server-only";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getVerifiedAuthClaims } from "@/modules/auth/server";

import { parseProviderClaimProviderId } from "./types";
import type {
  CurrentProviderClaimsResult,
  ProviderClaimRequest,
} from "./types";

export async function submitProviderClaim(
  providerId: unknown,
): Promise<
  | { status: "success"; claim: ProviderClaimRequest }
  | { status: "duplicate" }
  | { status: "unauthenticated" | "invalid" | "unavailable" | "error" }
> {
  const claims = await getVerifiedAuthClaims();
  if (!claims) return { status: "unauthenticated" };

  const parsedProviderId = parseProviderClaimProviderId(providerId);
  if (!parsedProviderId) return { status: "invalid" };

  try {
    const client = await createSupabaseServerClient();
    const { data: provider, error: providerError } = await client
      .from("providers")
      .select("id")
      .eq("id", parsedProviderId)
      .eq("status", "active")
      .maybeSingle();
    if (providerError) return { status: "error" };
    if (!provider) return { status: "unavailable" };

    const { data, error } = await client
      .from("provider_claim_requests")
      .insert({
        provider_id: provider.id,
        claimant_profile_id: claims.sub,
        status: "pending",
      })
      .select("id,provider_id,claimant_profile_id,status,created_at,updated_at")
      .single();
    if (!error && data) return { status: "success", claim: data };
    if (error?.code === "23505") return { status: "duplicate" };
    return { status: "error" };
  } catch {
    return { status: "error" };
  }
}

export async function getCurrentProviderClaims(): Promise<CurrentProviderClaimsResult> {
  const claims = await getVerifiedAuthClaims();
  if (!claims) return { claims: [], error: false };

  try {
    const client = await createSupabaseServerClient();
    const { data, error } = await client
      .from("provider_claim_requests")
      .select("id,provider_id,claimant_profile_id,status,created_at,updated_at")
      .eq("claimant_profile_id", claims.sub)
      .eq("status", "pending")
      .order("created_at", { ascending: false });
    return { claims: error ? [] : (data ?? []), error: Boolean(error) };
  } catch {
    return { claims: [], error: true };
  }
}
