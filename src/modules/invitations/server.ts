import "server-only";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getVerifiedAuthClaims } from "@/modules/auth/server";
import type { ProviderInvitation } from "./types";

export async function getProviderInvitations(providerId: string): Promise<{
  invitations: readonly ProviderInvitation[];
  error: boolean;
}> {
  const claims = await getVerifiedAuthClaims();
  if (!claims) return { invitations: [], error: false };
  try {
    const client = await createSupabaseServerClient();
    const { data, error } = await client
      .from("provider_invitations")
      .select(
        "id,provider_id,email,role,status,teacher_location_id,invited_by_profile_id,accepted_by_profile_id,expires_at,created_at,updated_at",
      )
      .eq("provider_id", providerId)
      .order("created_at", { ascending: false });
    if (error) return { invitations: [], error: true };
    const now = Date.now();
    const invitations = (data ?? []).map((i) => ({
      ...i,
      status:
        i.status === "pending" && Date.parse(i.expires_at) <= now
          ? "expired"
          : i.status,
    })) as ProviderInvitation[];
    return { invitations, error: false };
  } catch {
    return { invitations: [], error: true };
  }
}

export async function getProviderMembers(providerId: string) {
  const client = await createSupabaseServerClient();
  const { data, error } = await client.rpc("provider_list_memberships", {
    p_provider_id: providerId,
  });
  return { members: data ?? [], error: !!error };
}
