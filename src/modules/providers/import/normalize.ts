import { parseProviderSlug } from "../types";
import {
  PROVIDER_INTAKE_CONTRACT_VERSION,
  type CanonicalProviderLocation,
} from "./contract";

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

function hashText(value: string): string {
  let first = 2166136261;
  let second = 2246822519;
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    first ^= code;
    first = Math.imul(first, 16777619);
    second ^= code + index;
    second = Math.imul(second, 3266489917);
  }
  return `${(first >>> 0).toString(16).padStart(8, "0")}${(second >>> 0)
    .toString(16)
    .padStart(8, "0")}`;
}

function deriveSlug(name: string): string {
  const asciiSlug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/gu, "-")
    .replace(/^-+|-+$/gu, "");
  return parseProviderSlug(asciiSlug) ?? `provider-${hashText(name)}`;
}

export function deriveGeneratedSourceRecordId(
  sourceKey: string,
  sourceRunId: string,
  normalized: Pick<
    NormalizedProviderImportRecord,
    "normalizedSlug" | "normalizedName" | "rawPayload"
  >,
): string {
  const identity =
    normalized.normalizedSlug ??
    normalized.normalizedName ??
    JSON.stringify(normalized.rawPayload);
  return `generated-${hashText(`${sourceKey}\u0000${sourceRunId}\u0000${identity}`)}`;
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

const locationIdPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu;

function asLocations(value: unknown): CanonicalProviderLocation[] | null {
  if (value === undefined || value === null || value === "") return null;
  if (!Array.isArray(value) || value.length > 100) return null;
  const locations: CanonicalProviderLocation[] = [];
  for (const item of value) {
    if (typeof item !== "object" || item === null || Array.isArray(item))
      return null;
    const row = item as Record<string, unknown>;
    const name = asTrimmedString(row.name, 200);
    if (!name) return null;
    const locationId =
      row.id === undefined || row.id === null || row.id === ""
        ? null
        : typeof row.id === "string" && locationIdPattern.test(row.id.trim())
          ? row.id.trim().toLowerCase()
          : null;
    if (row.id !== undefined && row.id !== null && row.id !== "" && !locationId)
      return null;
    const textFields = [
      ["address_line1", 200],
      ["address_line2", 200],
      ["city", 120],
      ["region", 120],
      ["postal_code", 40],
      ["country", 120],
    ] as const;
    const location: Record<string, unknown> = { name };
    if (locationId) location.id = locationId;
    for (const [key, max] of textFields) {
      const parsed = asOptionalString(row[key], max);
      if (
        row[key] !== undefined &&
        row[key] !== null &&
        row[key] !== "" &&
        !parsed
      )
        return null;
      location[key] = parsed;
    }
    if (row.is_default !== undefined && typeof row.is_default !== "boolean")
      return null;
    if (
      row.sort_order !== undefined &&
      (!Number.isInteger(row.sort_order) ||
        Number(row.sort_order) < 0 ||
        Number(row.sort_order) > 100000)
    )
      return null;
    if (
      row.status !== undefined &&
      row.status !== "active" &&
      row.status !== "inactive"
    )
      return null;
    if (row.is_default !== undefined) location.is_default = row.is_default;
    if (row.sort_order !== undefined) location.sort_order = row.sort_order;
    if (row.status !== undefined) location.status = row.status;
    locations.push(location as CanonicalProviderLocation);
  }
  return locations;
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
  const normalizedLocations = asLocations(source.locations);
  const contractVersion =
    source.contractVersion === undefined || source.contractVersion === ""
      ? PROVIDER_INTAKE_CONTRACT_VERSION
      : (asTrimmedString(source.contractVersion, 80) ?? "");
  const suppliedSlug = asTrimmedString(source.slug, 120);
  const normalizedSlug = suppliedSlug
    ? parseProviderSlug(suppliedSlug)
    : normalizedName
      ? deriveSlug(normalizedName)
      : null;
  const validationErrors: string[] = [];
  const validationWarnings: string[] = [];

  if (contractVersion !== PROVIDER_INTAKE_CONTRACT_VERSION)
    validationErrors.push("unsupported_contract_version");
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
    source.locations !== undefined &&
    source.locations !== null &&
    !normalizedLocations
  )
    validationErrors.push("invalid_locations");
  if (
    normalizedLocations?.some(
      (location) => !location.address_line1 || !location.city,
    )
  )
    validationWarnings.push("incomplete_location_address");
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
    contractVersion,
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
    normalizedLocations,
    dedupeKey: normalizedSlug,
    validationErrors,
    validationWarnings,
  };
}
