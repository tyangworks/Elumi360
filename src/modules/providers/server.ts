import "server-only";

import { createSupabaseServerClient } from "@/lib/supabase/server";

import {
  PROVIDER_DIRECTORY_PAGE_SIZE,
  parseProviderDirectoryQuery,
  parseProviderSlug,
  type Provider,
  type ProviderDirectoryResult,
  type PublicProviderDetailResult,
} from "./types";

function escapeIlike(value: string): string {
  return value.replace(/[\\%_]/gu, (character) => `\\${character}`);
}

function quotePostgrestValue(value: string): string {
  return `"${value.replace(/["\\]/gu, (character) => `\\${character}`)}"`;
}

export async function getPublicProviders(
  search?: unknown,
  page?: unknown,
): Promise<ProviderDirectoryResult> {
  const query = parseProviderDirectoryQuery(search, page);
  const from = (query.page - 1) * PROVIDER_DIRECTORY_PAGE_SIZE;
  const to = from + PROVIDER_DIRECTORY_PAGE_SIZE;

  try {
    const client = await createSupabaseServerClient();
    let request = client
      .from("providers")
      .select(
        "id,slug,name,description,category,locality,website_url,status,created_at,updated_at",
      )
      .eq("status", "active")
      .order("name", { ascending: true })
      .order("slug", { ascending: true });
    if (query.search) {
      const pattern = `%${escapeIlike(query.search)}%`;
      const literal = quotePostgrestValue(pattern);
      request = request.or(`name.ilike.${literal},slug.ilike.${literal}`);
    }
    const { data, error } = await request.range(from, to);
    if (error) {
      return {
        providers: [],
        page: query.page,
        hasNextPage: false,
        error: true,
      };
    }
    const providers = (data ?? []) as Provider[];
    return {
      providers: providers.slice(0, PROVIDER_DIRECTORY_PAGE_SIZE),
      page: query.page,
      hasNextPage: providers.length > PROVIDER_DIRECTORY_PAGE_SIZE,
      error: false,
    };
  } catch {
    return { providers: [], page: query.page, hasNextPage: false, error: true };
  }
}

export async function getPublicProviderBySlug(
  value: unknown,
): Promise<PublicProviderDetailResult> {
  const slug = parseProviderSlug(value);
  if (!slug) return { status: "not_found" };

  try {
    const client = await createSupabaseServerClient();
    const { data, error } = await client
      .from("providers")
      .select(
        "id,slug,name,description,category,locality,website_url,status,created_at,updated_at",
      )
      .eq("slug", slug)
      .eq("status", "active")
      .maybeSingle();

    if (error) return { status: "error" };
    return data ? { status: "found", provider: data } : { status: "not_found" };
  } catch {
    return { status: "error" };
  }
}

export async function getPublicProviderById(
  value: unknown,
): Promise<PublicProviderDetailResult> {
  if (typeof value !== "string") return { status: "not_found" };
  try {
    const client = await createSupabaseServerClient();
    const { data, error } = await client
      .from("providers")
      .select(
        "id,slug,name,description,category,locality,website_url,status,created_at,updated_at",
      )
      .eq("id", value.trim())
      .eq("status", "active")
      .maybeSingle();
    if (error) return { status: "error" };
    return data ? { status: "found", provider: data } : { status: "not_found" };
  } catch {
    return { status: "error" };
  }
}
