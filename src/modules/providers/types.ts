import type { Database } from "@/types/database.types";

export type Provider = Database["public"]["Tables"]["providers"]["Row"];

export type CanonicalProviderType = Readonly<{
  id: string;
  slug: string;
  name_en: string;
  name_zh: string;
}>;

export type CanonicalActivityCategory = Readonly<{
  id: string;
  slug: string;
  name_en: string;
  name_zh: string;
}>;

export type PublicProvider = Provider &
  Readonly<{
    canonical_provider_types: readonly CanonicalProviderType[];
    canonical_activity_categories: readonly CanonicalActivityCategory[];
  }>;

export const PROVIDER_DIRECTORY_PAGE_SIZE = 12;
export const PROVIDER_DIRECTORY_MAX_PAGE = 1000;
export const PROVIDER_DIRECTORY_MAX_QUERY_LENGTH = 80;

export type ProviderDirectoryQuery = Readonly<{
  search: string;
  category: string;
  locality: string;
  page: number;
}>;

export type ProviderDirectoryResult = Readonly<{
  providers: readonly Provider[];
  page: number;
  hasNextPage: boolean;
  error: boolean;
}>;

export type ProviderFilterOptions = Readonly<{
  categories: readonly string[];
  localities: readonly string[];
  error: boolean;
}>;

export type PublicProviderDetailResult =
  | Readonly<{ status: "found"; provider: PublicProvider }>
  | Readonly<{ status: "not_found" }>
  | Readonly<{ status: "error" }>;

export function localizedProviderName(
  provider: Provider,
  locale: "en" | "zh" | "fr",
): string {
  return locale === "zh" ? (provider.name_zh ?? provider.name) : provider.name;
}

export function localizedProviderDescription(
  provider: Provider,
  locale: "en" | "zh" | "fr",
): string | null {
  return locale === "zh"
    ? (provider.description_zh ?? provider.description)
    : provider.description;
}

export function localizedProviderCategory(
  provider: Provider,
  locale: "en" | "zh" | "fr",
): string | null {
  return locale === "zh"
    ? (provider.category_zh ?? provider.category)
    : provider.category;
}

const providerSlugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function parseProviderSlug(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const slug = value.trim().toLowerCase();
  if (slug.length < 1 || slug.length > 120 || !providerSlugPattern.test(slug)) {
    return null;
  }
  return slug;
}

export function parseProviderDirectoryQuery(
  search: unknown,
  page: unknown,
  category?: unknown,
  locality?: unknown,
): ProviderDirectoryQuery {
  const normalizedSearch =
    typeof search === "string"
      ? search.trim().slice(0, PROVIDER_DIRECTORY_MAX_QUERY_LENGTH)
      : "";
  const parsedPage = typeof page === "string" ? Number(page) : Number.NaN;
  const normalizedCategory =
    typeof category === "string" ? category.trim().slice(0, 120) : "";
  const normalizedLocality =
    typeof locality === "string" ? locality.trim().slice(0, 160) : "";
  return {
    search: normalizedSearch,
    category: normalizedCategory,
    locality: normalizedLocality,
    page:
      Number.isInteger(parsedPage) &&
      parsedPage > 0 &&
      parsedPage <= PROVIDER_DIRECTORY_MAX_PAGE
        ? parsedPage
        : 1,
  };
}
