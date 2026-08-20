import type { Database } from "@/types/database.types";

export type Provider = Database["public"]["Tables"]["providers"]["Row"];

const providerSlugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function parseProviderSlug(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const slug = value.trim().toLowerCase();
  if (slug.length < 1 || slug.length > 120 || !providerSlugPattern.test(slug)) {
    return null;
  }
  return slug;
}
