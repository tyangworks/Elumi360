import "server-only";

import { createSupabaseServerClient } from "@/lib/supabase/server";

import {
  PROVIDER_DIRECTORY_PAGE_SIZE,
  parseProviderDirectoryQuery,
  parseProviderSlug,
  type Provider,
  type PublicProvider,
  type ProviderDirectoryResult,
  type ProviderFilterOptions,
  type PublicProviderDetailResult,
} from "./types";

async function attachCanonicalTaxonomy(
  client: Awaited<ReturnType<typeof createSupabaseServerClient>>,
  provider: Provider,
): Promise<PublicProvider | null> {
  const [categories, types] = await Promise.all([
    client
      .from("provider_activity_categories")
      .select("activity_categories(id,slug,name_en,name_zh)")
      .eq("provider_id", provider.id),
    client
      .from("provider_provider_types")
      .select("provider_types(id,slug,name_en,name_zh)")
      .eq("provider_id", provider.id),
  ]);
  if (!categories || !types)
    return {
      ...provider,
      canonical_activity_categories: [],
      canonical_provider_types: [],
    };
  if (categories.error || types.error) return null;
  const canonicalActivityCategories = (categories.data ?? [])
    .map((row) => row.activity_categories)
    .filter(Boolean) as PublicProvider["canonical_activity_categories"];
  const canonicalProviderTypes = (types.data ?? [])
    .map((row) => row.provider_types)
    .filter(Boolean) as PublicProvider["canonical_provider_types"];
  return {
    ...provider,
    canonical_activity_categories: canonicalActivityCategories,
    canonical_provider_types: canonicalProviderTypes,
  };
}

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
        Object.fromEntries(
          Object.entries(row).filter(
            ([key]) => key !== "relevance_score" && key !== "has_next_page",
          ),
        ) as Provider,
    );
    const canonicalProviders = await Promise.all(
      providers.map((provider) => attachCanonicalTaxonomy(client, provider)),
    );
    if (canonicalProviders.some((provider) => provider === null)) {
      return {
        providers: [],
        page: query.page,
        hasNextPage: false,
        error: true,
      };
    }
    return {
      providers: canonicalProviders
        .filter((provider): provider is PublicProvider => provider !== null)
        .slice(0, PROVIDER_DIRECTORY_PAGE_SIZE),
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
    const providersResult = await client
      .from("providers")
      .select("category,locality")
      .eq("status", "active");
    const categoriesResult = await client
      .from("activity_categories")
      .select("slug")
      .eq("status", "active");
    if (categoriesResult.error || providersResult.error)
      return { categories: [], localities: [], error: true };
    const categories = new Set<string>();
    const localities = new Set<string>();
    for (const row of categoriesResult.data ?? []) {
      if (typeof row.slug === "string" && row.slug.trim())
        categories.add(row.slug.trim());
    }
    for (const row of providersResult.data ?? []) {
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
        "id,slug,name,alternate_name,name_zh,description,description_zh,category,category_zh,activity_types,audience_age_min,audience_age_max,locality,region,service_area,public_address,public_phone,public_email,website_url,social_links,logo_url,cover_image_url,status,created_at,updated_at",
      )
      .eq("slug", slug)
      .eq("status", "active")
      .maybeSingle();

    if (error) return { status: "error" };
    if (!data) return { status: "not_found" };
    const provider = await attachCanonicalTaxonomy(client, data);
    return provider ? { status: "found", provider } : { status: "error" };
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
        "id,slug,name,alternate_name,name_zh,description,description_zh,category,category_zh,activity_types,audience_age_min,audience_age_max,locality,region,service_area,public_address,public_phone,public_email,website_url,social_links,logo_url,cover_image_url,status,created_at,updated_at",
      )
      .eq("id", value.trim())
      .eq("status", "active")
      .maybeSingle();
    if (error) return { status: "error" };
    if (!data) return { status: "not_found" };
    const provider = await attachCanonicalTaxonomy(client, data);
    return provider ? { status: "found", provider } : { status: "error" };
  } catch {
    return { status: "error" };
  }
}
