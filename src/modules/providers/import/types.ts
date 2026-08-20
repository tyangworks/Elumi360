export type ProviderImportSourceRecord = Readonly<{
  sourceRecordId: unknown;
  sourceUrl?: unknown;
  name: unknown;
  slug?: unknown;
  rawPayload?: unknown;
}>;

export type NormalizedProviderImportRecord = Readonly<{
  sourceRecordId: string | null;
  sourceUrl: string | null;
  rawPayload: Record<string, unknown>;
  normalizedSlug: string | null;
  normalizedName: string | null;
  dedupeKey: string | null;
  validationErrors: readonly string[];
}>;
