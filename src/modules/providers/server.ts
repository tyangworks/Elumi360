import "server-only";

import { createSupabaseServerClient } from "@/lib/supabase/server";

import { parseProviderSlug, type Provider } from "./types";

export async function getPublicProviderBySlug(
  value: unknown,
): Promise<Provider | null> {
  const slug = parseProviderSlug(value);
  if (!slug) return null;

  try {
    const client = await createSupabaseServerClient();
    const { data, error } = await client
      .from("providers")
      .select("id,slug,name,status,created_at,updated_at")
      .eq("slug", slug)
      .eq("status", "active")
      .maybeSingle();

    return error ? null : data;
  } catch {
    return null;
  }
}
