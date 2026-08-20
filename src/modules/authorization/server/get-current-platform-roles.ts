import "server-only";

import { AppError } from "@/lib/errors";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getVerifiedAuthClaims } from "@/modules/auth/server";

import { parsePlatformRole, type PlatformRole } from "../platform-role";

export async function getCurrentPlatformRoles(): Promise<PlatformRole[]> {
  const claims = await getVerifiedAuthClaims();
  if (!claims) return [];

  try {
    const client = await createSupabaseServerClient();
    const { data, error } = await client
      .from("platform_role_assignments")
      .select("role")
      .eq("profile_id", claims.sub);

    if (error) throw error;
    return (data ?? []).map(({ role }) => parsePlatformRole(role));
  } catch (error) {
    throw new AppError(
      "authorization_lookup_failed",
      "Authorization lookup failed.",
      {
        cause: error,
      },
    );
  }
}
