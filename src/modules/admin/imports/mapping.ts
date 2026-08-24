export const MAPPABLE_PROVIDER_FIELDS = [
  "name",
  "slug",
  "name_zh",
  "alternate_name",
  "description",
  "description_zh",
  "category",
  "category_zh",
  "locality",
  "region",
  "service_area",
  "public_address",
  "public_phone",
  "public_email",
  "website_url",
  "activity_types",
  "audience_age_min",
  "audience_age_max",
  "social_links",
  "logo_url",
  "cover_image_url",
  "locations",
] as const;

export type MappableProviderField = (typeof MAPPABLE_PROVIDER_FIELDS)[number];
export type ProviderCsvMapping = Readonly<Record<string, string | null>>;

export type ProviderCsvMappingSuggestion = Readonly<{
  header: string;
  target: MappableProviderField | null;
  confidence: "high" | "ambiguous" | "unknown" | "system";
}>;

const aliases: Record<string, MappableProviderField> = {
  provider: "name",
  provider_name: "name",
  provider_title: "name",
  display_name: "name",
  provider_slug: "slug",
  name_en: "name",
  title: "name",
  chinese_name: "name_zh",
  website: "website_url",
  url: "website_url",
  email: "public_email",
  phone: "public_phone",
  address: "public_address",
  location: "locations",
  location_json: "locations",
  locations_json: "locations",
  description_en: "description",
};

const ambiguousHeaders = new Set(["contact", "type", "category_name"]);

const systemHeaders = new Set([
  "id",
  "contract_version",
  "source_record_id",
  "source_key",
  "source_run_id",
  "source_url",
  "created_at",
  "updated_at",
  "status",
]);

function normalizeHeader(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/gu, "_")
    .replace(/^_+|_+$/gu, "");
}

export function suggestProviderCsvMappings(
  headers: readonly string[],
): readonly ProviderCsvMappingSuggestion[] {
  return headers.map((header) => {
    const normalized = normalizeHeader(header);
    if (systemHeaders.has(normalized)) {
      return { header, target: null, confidence: "system" };
    }
    if (ambiguousHeaders.has(normalized)) {
      return { header, target: null, confidence: "ambiguous" };
    }
    if ((MAPPABLE_PROVIDER_FIELDS as readonly string[]).includes(normalized)) {
      return {
        header,
        target: normalized as MappableProviderField,
        confidence: "high",
      };
    }
    const alias = aliases[normalized];
    if (alias) return { header, target: alias, confidence: "high" };
    return { header, target: null, confidence: "unknown" };
  });
}

export function mappingNeedsDecision(
  suggestions: readonly ProviderCsvMappingSuggestion[],
  mapping: ProviderCsvMapping,
): boolean {
  return suggestions.some(
    (suggestion) =>
      (suggestion.confidence === "unknown" ||
        suggestion.confidence === "ambiguous") &&
      !Object.prototype.hasOwnProperty.call(mapping, suggestion.header),
  );
}

export function mappingForParser(
  suggestions: readonly ProviderCsvMappingSuggestion[],
  mapping: ProviderCsvMapping,
): Record<string, string | null> {
  return Object.fromEntries(
    suggestions.map((suggestion) => [
      suggestion.header,
      Object.prototype.hasOwnProperty.call(mapping, suggestion.header)
        ? mapping[suggestion.header]
        : suggestion.target,
    ]),
  );
}
