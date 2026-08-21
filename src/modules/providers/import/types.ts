export type ProviderImportSourceRecord = Readonly<{
  sourceRecordId: unknown;
  sourceUrl?: unknown;
  name: unknown;
  slug?: unknown;
  description?: unknown;
  category?: unknown;
  locality?: unknown;
  websiteUrl?: unknown;
  rawPayload?: unknown;
}>;

export type NormalizedProviderImportRecord = Readonly<{
  sourceRecordId: string | null;
  sourceUrl: string | null;
  rawPayload: Record<string, unknown>;
  normalizedSlug: string | null;
  normalizedName: string | null;
  normalizedDescription: string | null;
  normalizedCategory: string | null;
  normalizedLocality: string | null;
  normalizedWebsiteUrl: string | null;
  dedupeKey: string | null;
  validationErrors: readonly string[];
}>;
