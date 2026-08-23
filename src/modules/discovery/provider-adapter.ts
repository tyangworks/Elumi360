import type {
  DiscoveryCard,
  DiscoveryResult,
  ProviderDiscoveryInput,
} from "./types";

type ProviderSource = Readonly<{
  id: string;
  slug: string;
  name: string;
  name_zh: string | null;
  description: string | null;
  description_zh: string | null;
  category: string | null;
  category_zh: string | null;
  locality: string | null;
}>;

function toCard(provider: ProviderSource): DiscoveryCard {
  return {
    id: provider.id,
    href: `/providers/${provider.slug}`,
    titleEn: provider.name,
    titleZh: provider.name_zh,
    descriptionEn: provider.description,
    descriptionZh: provider.description_zh,
    categoryEn: provider.category,
    categoryZh: provider.category_zh,
    locality: provider.locality,
    source: "providers",
    capabilities: {
      claim: true,
      schedule: false,
      availability: false,
      reviews: false,
      popularity: false,
    },
  };
}

export function adaptProvidersToDiscovery({
  providers,
  filters,
}: ProviderDiscoveryInput): DiscoveryResult {
  return {
    cards: providers.providers.map(toCard),
    filters: {
      categories: filters.categories,
      localities: filters.localities,
    },
    page: providers.page,
    hasNextPage: providers.hasNextPage,
    error: providers.error || filters.error,
  };
}
