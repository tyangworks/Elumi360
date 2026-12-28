import "server-only";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getVerifiedAuthClaims } from "@/modules/auth/server";

import { getProfilesTable } from "./types";
import type { Profile } from "./types";

export type CurrentProfile = {
  claims: Awaited<ReturnType<typeof getVerifiedAuthClaims>>;
  profile: Profile | null;
};

export async function getCurrentProfile(): Promise<CurrentProfile> {
  const claims = await getVerifiedAuthClaims();
  if (!claims) return { claims: null, profile: null };

  try {
    const client = await createSupabaseServerClient();
    const { data, error } = await getProfilesTable(client)
      .select(
        "id,display_name,contact_phone,preferred_language,timezone,address_line1,address_line2,city,region,postal_code,country,created_at,updated_at",
      )
      .eq("id", claims.sub)
      .maybeSingle();

    return { claims, profile: error ? null : data };
  } catch {
    return { claims, profile: null };
  }
}
