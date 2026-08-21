import { parseProviderSlug } from "../types";

import type {
  NormalizedProviderImportRecord,
  ProviderImportSourceRecord,
} from "./types";

function asTrimmedString(value: unknown, maxLength: number): string | null {
  if (typeof value !== "string") return null;
  const normalized = value.trim();
  return normalized.length > 0 && normalized.length <= maxLength
    ? normalized
    : null;
}

function asOptionalString(value: unknown, maxLength: number): string | null {
  if (value === undefined || value === null || value === "") return null;
  return asTrimmedString(value, maxLength);
}

function asWebsiteUrl(value: unknown): string | null {
  const normalized = asOptionalString(value, 2048);
  if (!normalized) return null;
  try {
    const url = new URL(normalized);
    return url.protocol === "http:" || url.protocol === "https:"
      ? normalized
      : null;
  } catch {
    return null;
  }
}

function deriveSlug(name: string): string | null {
  return parseProviderSlug(
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/gu, "-")
      .replace(/^-+|-+$/gu, ""),
  );
}

function asPayload(value: unknown): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return {};
  }
  return value as Record<string, unknown>;
}

export function normalizeProviderImportRecord(
  source: ProviderImportSourceRecord,
): NormalizedProviderImportRecord {
  const sourceRecordId = asTrimmedString(source.sourceRecordId, 200);
  const sourceUrl = asTrimmedString(source.sourceUrl, 2048);
  const normalizedName = asTrimmedString(source.name, 200);
  const normalizedDescription = asOptionalString(source.description, 2000);
  const normalizedCategory = asOptionalString(source.category, 120);
  const normalizedLocality = asOptionalString(source.locality, 160);
  const normalizedWebsiteUrl = asWebsiteUrl(source.websiteUrl);
  const suppliedSlug = asTrimmedString(source.slug, 120);
  const normalizedSlug = suppliedSlug
    ? parseProviderSlug(suppliedSlug)
    : normalizedName
      ? deriveSlug(normalizedName)
      : null;
  const validationErrors: string[] = [];

  if (!sourceRecordId) validationErrors.push("invalid_source_record_id");
  if (!normalizedName) validationErrors.push("invalid_name");
  if (!normalizedSlug) validationErrors.push("invalid_slug");
  if (
    source.description !== undefined &&
    source.description !== null &&
    !normalizedDescription
  ) {
    validationErrors.push("invalid_description");
  }
  if (
    source.category !== undefined &&
    source.category !== null &&
    !normalizedCategory
  ) {
    validationErrors.push("invalid_category");
  }
  if (
    source.locality !== undefined &&
    source.locality !== null &&
    !normalizedLocality
  ) {
    validationErrors.push("invalid_locality");
  }
  if (
    source.websiteUrl !== undefined &&
    source.websiteUrl !== null &&
    !normalizedWebsiteUrl
  ) {
    validationErrors.push("invalid_website_url");
  }
  if (
    source.rawPayload !== undefined &&
    Object.keys(asPayload(source.rawPayload)).length === 0
  ) {
    if (
      typeof source.rawPayload !== "object" ||
      source.rawPayload === null ||
      Array.isArray(source.rawPayload)
    ) {
      validationErrors.push("invalid_raw_payload");
    }
  }

  return {
    sourceRecordId,
    sourceUrl,
    rawPayload: asPayload(source.rawPayload),
    normalizedSlug,
    normalizedName,
    normalizedDescription,
    normalizedCategory,
    normalizedLocality,
    normalizedWebsiteUrl,
    dedupeKey: normalizedSlug,
    validationErrors,
  };
}
