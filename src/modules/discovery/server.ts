import "server-only";

import {
  getPublicProviderFilterOptions,
  getPublicProviders,
} from "@/modules/providers/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { adaptProvidersToDiscovery } from "./provider-adapter";
import type { DiscoveryResult } from "./types";
import type { ProgramDiscoveryCard } from "./types";

export async function getDiscoveryPrograms(
  search?: unknown,
  category?: unknown,
  locality?: unknown,
  page?: unknown,
): Promise<{ programs: readonly ProgramDiscoveryCard[]; error: boolean }> {
  try {
    const client = await createSupabaseServerClient();
    const { data, error } = await client.rpc(
      "public_list_discoverable_programs",
      {
        p_query: typeof search === "string" ? search : undefined,
        p_category: typeof category === "string" ? category : undefined,
        p_locality: typeof locality === "string" ? locality : undefined,
        p_page: typeof page === "string" ? Number(page) || 1 : 1,
      },
    );
    return {
      programs: error
        ? []
        : ((data ?? []).map((row) => ({
            id: row.id,
            href: `/providers/${row.provider_slug}`,
            titleEn: row.title_en,
            titleZh: row.title_zh,
            descriptionEn: row.short_description_en ?? null,
            descriptionZh: row.short_description_zh ?? null,
            categoryEn: row.category_name_en,
            categoryZh: row.category_name_zh,
            locality: row.locality ?? null,
          })) as ProgramDiscoveryCard[]),
      error: Boolean(error),
    };
  } catch {
    return { programs: [], error: true };
  }
}

export async function getDiscoveryResults(
  search?: unknown,
  page?: unknown,
  category?: unknown,
  locality?: unknown,
): Promise<DiscoveryResult> {
  const [providers, filters] = await Promise.all([
    getPublicProviders(search, page, category, locality),
    getPublicProviderFilterOptions(),
  ]);
  return adaptProvidersToDiscovery({ providers, filters });
}
