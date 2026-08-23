import "server-only";

import {
  getPublicProviderFilterOptions,
  getPublicProviders,
} from "@/modules/providers/server";
import { adaptProvidersToDiscovery } from "./provider-adapter";
import type { DiscoveryResult } from "./types";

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
