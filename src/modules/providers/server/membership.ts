import "server-only";

import { AppError } from "@/lib/errors";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getVerifiedAuthClaims } from "@/modules/auth/server";

import {
  parseProviderId,
  parseProviderMembershipRole,
  type ProviderMembership,
  type ProviderMembershipRole,
} from "../membership";

export async function getCurrentProviderMembership(
  providerId: unknown,
): Promise<ProviderMembership | null> {
  const parsedProviderId = parseProviderId(providerId);
  const claims = await getVerifiedAuthClaims();
  if (!parsedProviderId || !claims) return null;

  try {
    const client = await createSupabaseServerClient();
    const { data, error } = await client
      .from("provider_memberships")
      .select("provider_id,profile_id,role,status,created_at,updated_at")
      .eq("provider_id", parsedProviderId)
      .eq("profile_id", claims.sub)
      .maybeSingle();

    if (error) {
      throw new AppError(
        "authorization_lookup_failed",
        "Authorization lookup failed.",
        { cause: error },
      );
    }
    return data;
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(
      "authorization_lookup_failed",
      "Authorization lookup failed.",
      { cause: error },
    );
  }
}

export async function hasCurrentProviderMembership(
  providerId: unknown,
  role?: ProviderMembershipRole | unknown,
): Promise<boolean> {
  const parsedRole =
    role === undefined ? undefined : parseProviderMembershipRole(role);
  if (role !== undefined && !parsedRole) return false;
  const membership = await getCurrentProviderMembership(providerId);
  return (
    membership?.status === "active" &&
    (parsedRole === undefined || membership.role === parsedRole)
  );
}

export async function requireCurrentProviderMembership(
  providerId: unknown,
  role?: ProviderMembershipRole | unknown,
): Promise<ProviderMembership> {
  if (!(await getVerifiedAuthClaims())) {
    throw new AppError("unauthenticated", "Authentication is required.");
  }

  if (!(await hasCurrentProviderMembership(providerId, role))) {
    throw new AppError(
      "forbidden",
      "The required Provider membership is missing.",
    );
  }

  const membership = await getCurrentProviderMembership(providerId);
  if (!membership || membership.status !== "active") {
    throw new AppError(
      "forbidden",
      "The required Provider membership is missing.",
    );
  }
  return membership;
}
