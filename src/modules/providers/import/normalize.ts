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

function asAge(value: unknown): number | null {
  return typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 0 &&
    value <= 125
    ? value
    : null;
}

function asStringList(value: unknown): string[] | null {
  if (!Array.isArray(value)) return null;
  const values = value
    .map((item) => asTrimmedString(item, 120))
    .filter((item): item is string => Boolean(item));
  return values.length > 0 && values.length <= 12 ? [...new Set(values)] : null;
}

function asSocialLinks(value: unknown): Record<string, string> | null {
  if (typeof value !== "object" || value === null || Array.isArray(value))
    return null;
  const entries = Object.entries(value).flatMap(([key, item]) => {
    const url = asWebsiteUrl(item);
    return url &&
      ["facebook", "instagram", "youtube", "linkedin", "tiktok"].includes(
        key.toLowerCase(),
      )
      ? [[key.toLowerCase(), url] as const]
      : [];
  });
  return entries.length ? Object.fromEntries(entries) : null;
}

function asPhone(value: unknown): string | null {
  const normalized = asOptionalString(value, 40);
  return normalized && /^[+0-9(). -]+$/u.test(normalized) ? normalized : null;
}

function asEmail(value: unknown): string | null {
  const normalized = asOptionalString(value, 320);
  return normalized && /^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(normalized)
    ? normalized
    : null;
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
  const normalizedAlternateName = asOptionalString(source.alternateName, 200);
  const normalizedNameZh = asOptionalString(source.nameZh, 200);
  const normalizedDescriptionZh = asOptionalString(source.descriptionZh, 2000);
  const normalizedCategoryZh = asOptionalString(source.categoryZh, 120);
  const normalizedActivityTypes = asStringList(source.activityTypes);
  const normalizedAudienceAgeMin = asAge(source.audienceAgeMin);
  const normalizedAudienceAgeMax = asAge(source.audienceAgeMax);
  const normalizedRegion = asOptionalString(source.region, 120);
  const normalizedServiceArea = asOptionalString(source.serviceArea, 500);
  const normalizedPublicAddress = asOptionalString(source.publicAddress, 500);
  const normalizedPublicPhone = asPhone(source.publicPhone);
  const normalizedPublicEmail = asEmail(source.publicEmail);
  const normalizedSocialLinks = asSocialLinks(source.socialLinks);
  const normalizedLogoUrl = asWebsiteUrl(source.logoUrl);
  const normalizedCoverImageUrl = asWebsiteUrl(source.coverImageUrl);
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
  const optionalChecks: readonly [unknown, string][] = [
    [source.alternateName, "invalid_alternate_name"],
    [source.nameZh, "invalid_name_zh"],
    [source.descriptionZh, "invalid_description_zh"],
    [source.categoryZh, "invalid_category_zh"],
    [source.region, "invalid_region"],
    [source.serviceArea, "invalid_service_area"],
    [source.publicAddress, "invalid_public_address"],
  ];
  for (const [value, error] of optionalChecks) {
    if (
      value !== undefined &&
      value !== null &&
      value !== "" &&
      !asTrimmedString(
        value,
        error === "invalid_service_area" || error === "invalid_public_address"
          ? 500
          : error === "invalid_description_zh"
            ? 2000
            : error === "invalid_category_zh"
              ? 120
              : 200,
      )
    )
      validationErrors.push(error);
  }
  if (
    source.publicPhone !== undefined &&
    source.publicPhone !== null &&
    source.publicPhone !== "" &&
    (!normalizedPublicPhone || !/^[+0-9(). -]+$/u.test(normalizedPublicPhone))
  )
    validationErrors.push("invalid_public_phone");
  if (
    source.publicEmail !== undefined &&
    source.publicEmail !== null &&
    source.publicEmail !== "" &&
    (!normalizedPublicEmail ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(normalizedPublicEmail))
  )
    validationErrors.push("invalid_public_email");
  if (
    source.activityTypes !== undefined &&
    source.activityTypes !== null &&
    !normalizedActivityTypes
  )
    validationErrors.push("invalid_activity_types");
  if (
    source.audienceAgeMin !== undefined &&
    source.audienceAgeMin !== null &&
    normalizedAudienceAgeMin === null
  )
    validationErrors.push("invalid_audience_age_min");
  if (
    source.audienceAgeMax !== undefined &&
    source.audienceAgeMax !== null &&
    normalizedAudienceAgeMax === null
  )
    validationErrors.push("invalid_audience_age_max");
  if (
    normalizedAudienceAgeMin !== null &&
    normalizedAudienceAgeMax !== null &&
    normalizedAudienceAgeMin > normalizedAudienceAgeMax
  )
    validationErrors.push("invalid_audience_age_range");
  if (
    source.socialLinks !== undefined &&
    source.socialLinks !== null &&
    !normalizedSocialLinks
  )
    validationErrors.push("invalid_social_links");
  if (
    source.logoUrl !== undefined &&
    source.logoUrl !== null &&
    source.logoUrl !== "" &&
    !normalizedLogoUrl
  )
    validationErrors.push("invalid_logo_url");
  if (
    source.coverImageUrl !== undefined &&
    source.coverImageUrl !== null &&
    source.coverImageUrl !== "" &&
    !normalizedCoverImageUrl
  )
    validationErrors.push("invalid_cover_image_url");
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
    normalizedAlternateName,
    normalizedNameZh,
    normalizedDescriptionZh,
    normalizedCategoryZh,
    normalizedActivityTypes,
    normalizedAudienceAgeMin,
    normalizedAudienceAgeMax,
    normalizedRegion,
    normalizedServiceArea,
    normalizedPublicAddress,
    normalizedPublicPhone,
    normalizedPublicEmail,
    normalizedSocialLinks,
    normalizedLogoUrl,
    normalizedCoverImageUrl,
    dedupeKey: normalizedSlug,
    validationErrors,
  };
}
