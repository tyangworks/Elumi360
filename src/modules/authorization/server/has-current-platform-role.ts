import "server-only";

import { AppError } from "@/lib/errors";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getVerifiedAuthClaims } from "@/modules/auth/server";

import { parsePlatformRole, type PlatformRole } from "../platform-role";

export async function hasCurrentPlatformRole(
  role: PlatformRole | unknown,
): Promise<boolean> {
  const parsedRole = parsePlatformRole(role);
  if (!(await getVerifiedAuthClaims())) return false;

  try {
    const client = await createSupabaseServerClient();
    const { data, error } = await client.rpc("has_platform_role", {
      p_role: parsedRole,
    });
    if (error || typeof data !== "boolean") {
      throw new AppError(
        "authorization_lookup_failed",
        "Authorization lookup failed.",
      );
    }
    return data;
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(
      "authorization_lookup_failed",
      "Authorization lookup failed.",
      {
        cause: error,
      },
    );
  }
}
