import "server-only";

import { createSupabaseServerClient } from "@/lib/supabase/server";

export type VerifiedAuthClaims = Readonly<{
  sub: string;
  email?: string;
  [key: string]: unknown;
}>;

export async function getVerifiedAuthClaims(): Promise<VerifiedAuthClaims | null> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getClaims();
  const claims = data?.claims;

  if (
    error ||
    !claims ||
    typeof claims.sub !== "string" ||
    claims.sub.length === 0
  ) {
    return null;
  }

  return claims as VerifiedAuthClaims;
}

export async function requireVerifiedAuthClaims() {
  const claims = await getVerifiedAuthClaims();
  return claims;
}
