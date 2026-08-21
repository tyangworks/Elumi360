import "server-only";

import { createSupabaseServerClient } from "@/lib/supabase/server";

import {
  PROVIDER_DIRECTORY_PAGE_SIZE,
  parseProviderDirectoryQuery,
  parseProviderSlug,
  type Provider,
  type ProviderDirectoryResult,
  type ProviderFilterOptions,
  type PublicProviderDetailResult,
} from "./types";

export async function getPublicProviders(
  search?: unknown,
  page?: unknown,
  category?: unknown,
  locality?: unknown,
): Promise<ProviderDirectoryResult> {
  const query = parseProviderDirectoryQuery(search, page, category, locality);

  try {
    const client = await createSupabaseServerClient();
    const { data, error } = await client.rpc("search_public_providers", {
      p_query: query.search,
      p_category: query.category,
      p_locality: query.locality,
      p_page: query.page,
      p_page_size: PROVIDER_DIRECTORY_PAGE_SIZE,
    });
    if (error) {
      return {
        providers: [],
        page: query.page,
        hasNextPage: false,
        error: true,
      };
    }
    const rows = data ?? [];
    const providers = rows.map(
      (row) =>
        ({
          id: row.id,
          slug: row.slug,
          name: row.name,
          description: row.description,
          category: row.category,
          locality: row.locality,
          website_url: row.website_url,
          status: row.status,
          created_at: row.created_at,
          updated_at: row.updated_at,
        }) as Provider,
    );
    return {
      providers: providers.slice(0, PROVIDER_DIRECTORY_PAGE_SIZE),
      page: query.page,
      hasNextPage: rows.length > PROVIDER_DIRECTORY_PAGE_SIZE,
      error: false,
    };
  } catch {
    return { providers: [], page: query.page, hasNextPage: false, error: true };
  }
}

export async function getPublicProviderFilterOptions(): Promise<ProviderFilterOptions> {
  try {
    const client = await createSupabaseServerClient();
    const { data, error } = await client
      .from("providers")
      .select("category,locality")
      .eq("status", "active");
    if (error) return { categories: [], localities: [], error: true };
    const categories = new Set<string>();
    const localities = new Set<string>();
    for (const row of data ?? []) {
      if (row.category?.trim()) categories.add(row.category.trim());
      if (row.locality?.trim()) localities.add(row.locality.trim());
    }
    return {
      categories: [...categories].sort((a, b) => a.localeCompare(b)),
      localities: [...localities].sort((a, b) => a.localeCompare(b)),
      error: false,
    };
  } catch {
    return { categories: [], localities: [], error: true };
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
