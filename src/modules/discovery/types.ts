import type {
  ProviderFilterOptions,
  ProviderDirectoryResult,
} from "@/modules/providers/types";

export type DiscoverySource = "providers";
export type ProgramDiscoveryCard = Readonly<{
  id: string;
  href: string;
  titleEn: string;
  titleZh: string;
  descriptionEn: string | null;
  descriptionZh: string | null;
  categoryEn: string;
  categoryZh: string;
  locality: string | null;
}>;

export type DiscoveryCard = Readonly<{
  id: string;
  href: string;
  titleEn: string;
  titleZh: string | null;
  descriptionEn: string | null;
  descriptionZh: string | null;
  categoryEn: string | null;
  categoryZh: string | null;
  locality: string | null;
  source: DiscoverySource;
  capabilities: Readonly<{
    claim: boolean;
    schedule: false;
    availability: false;
    reviews: false;
    popularity: false;
  }>;
}>;

export type DiscoveryFilters = Readonly<{
  categories: readonly string[];
  localities: readonly string[];
}>;

export type DiscoveryResult = Readonly<{
  cards: readonly DiscoveryCard[];
  filters: DiscoveryFilters;
  page: number;
  hasNextPage: boolean;
  error: boolean;
}>;

export type ProviderDiscoveryInput = Readonly<{
  providers: ProviderDirectoryResult;
  filters: ProviderFilterOptions;
}>;
