import type { Database } from "@/types/database.types";

export type ProviderMembership =
  Database["public"]["Tables"]["provider_memberships"]["Row"];
export type ProviderMembershipRole =
  Database["public"]["Enums"]["provider_membership_role"];
export type ProviderMembershipStatus =
  Database["public"]["Enums"]["provider_membership_status"];

export function parseProviderMembershipRole(
  value: unknown,
): ProviderMembershipRole | null {
  return value === "owner" || value === "staff" ? value : null;
}

export function parseProviderId(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const id = value.trim();
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu.test(
    id,
  )
    ? id
    : null;
}
