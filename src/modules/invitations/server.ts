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
    const { data, error } = await (client as unknown as InvitationQueryClient)
      .from("provider_invitations")
      .select("*")
      .eq("provider_id", providerId)
      .order("created_at", { ascending: false });
    if (error) return { invitations: [], error: true };
    return { invitations: (data ?? []) as ProviderInvitation[], error: false };
  } catch {
    return { invitations: [], error: true };
  }
}

export async function getProviderMembers(providerId: string): Promise<{
  members: readonly {
    provider_id: string;
    profile_id: string;
    role: string;
    status: string;
    created_at: string;
  }[];
  error: boolean;
}> {
  const claims = await getVerifiedAuthClaims();
  if (!claims) return { members: [], error: false };
  try {
    const client = await createSupabaseServerClient();
    const { data, error } = await client
      .from("provider_memberships")
      .select("provider_id,profile_id,role,status,created_at")
      .eq("provider_id", providerId)
      .order("created_at", { ascending: true });
    if (error) return { members: [], error: true };
    return { members: data ?? [], error: false };
  } catch {
    return { members: [], error: true };
  }
}

type InvitationQueryClient = {
  from: (table: string) => {
    select: (cols: string) => {
      eq: (
        col: string,
        val: string,
      ) => {
        order: (
          col: string,
          opts: { ascending: boolean },
        ) => Promise<{ data: unknown; error: unknown }>;
      };
    };
  };
};
