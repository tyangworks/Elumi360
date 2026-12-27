import type { Database, Json } from "@/types/database.types";

export type ManagedProvider = Database["public"]["Tables"]["providers"]["Row"];
export type ProviderPortalPayload = Record<string, Json | undefined>;

export type ProviderEntryDestination = "zero" | "dashboard" | "workspace";

export function resolveProviderEntryDestination(
  manageableProviderCount: number,
  recentProviderIsManageable = false,
): ProviderEntryDestination {
  if (recentProviderIsManageable || manageableProviderCount === 1)
    return "dashboard";
  if (manageableProviderCount > 1) return "workspace";
  return "zero";
}

function isValidInitialLocation(value: unknown) {
  if (value === undefined || value === null) return true;
  if (typeof value !== "object" || Array.isArray(value)) return false;
  const location = value as Record<string, unknown>;
  if (
    typeof location.name !== "string" ||
    location.name.trim().length < 1 ||
    location.name.trim().length > 200
  )
    return false;
  for (const key of [
    "address_line1",
    "address_line2",
    "city",
    "region",
    "postal_code",
    "country",
  ]) {
    const field = location[key];
    if (field !== null && field !== undefined && typeof field !== "string")
      return false;
  }
  return true;
}

export function isValidProviderPortalPayload(
  payload: ProviderPortalPayload,
  options: { requireSlug?: boolean } = {},
) {
  const requireSlug = options.requireSlug ?? true;
  const slug = payload.slug;
  if (
    (requireSlug && typeof slug !== "string") ||
    (slug !== undefined &&
      slug !== null &&
      (typeof slug !== "string" ||
        !/^[a-z0-9]+(?:-[a-z0-9]+)*$/u.test(slug) ||
        slug.length > 120))
  )
    return false;
  const name = payload.name;
  if (typeof name !== "string" || name.length < 1 || name.length > 200)
    return false;
  if (!isValidInitialLocation(payload.initial_location)) return false;
  const min =
    payload.audience_age_min == null || payload.audience_age_min === ""
      ? null
      : Number(payload.audience_age_min);
  const max =
    payload.audience_age_max == null || payload.audience_age_max === ""
      ? null
      : Number(payload.audience_age_max);
  if (
    (min !== null && (!Number.isInteger(min) || min < 0 || min > 125)) ||
    (max !== null && (!Number.isInteger(max) || max < 0 || max > 125)) ||
    (min !== null && max !== null && min > max)
  )
    return false;
  if (
    payload.social_links !== undefined &&
    payload.social_links !== null &&
    (typeof payload.social_links !== "object" ||
      Array.isArray(payload.social_links))
  )
    return false;
  for (const key of ["website_url", "logo_url", "cover_image_url"]) {
    const value = payload[key];
    if (
      value !== undefined &&
      value !== null &&
      value !== "" &&
      (typeof value !== "string" || !/^https?:\/\/[^\s]+$/u.test(value))
    )
      return false;
  }
  if (
    payload.public_email &&
    (typeof payload.public_email !== "string" ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(payload.public_email))
  )
    return false;
  if (
    payload.social_links &&
    typeof payload.social_links === "object" &&
    !Array.isArray(payload.social_links)
  ) {
    for (const [key, value] of Object.entries(payload.social_links))
      if (
        !["facebook", "instagram", "youtube", "linkedin", "tiktok"].includes(
          key,
        ) ||
        typeof value !== "string" ||
        !/^https?:\/\/[^\s]+$/u.test(value)
      )
        return false;
  }
  return true;
}

export function providerPortalPayload(
  formData: FormData,
  options: { includeSlug?: boolean } = {},
): ProviderPortalPayload | null {
  const includeSlug = options.includeSlug ?? true;
  const text = (key: string) => {
    const value = formData.get(key);
    return typeof value === "string" && value.trim() ? value.trim() : null;
  };
  const activities = text("activity_types");
  let socialLinks: Json = null;
  const socialText = text("social_links");
  let invalid = false;
  if (socialText) {
    try {
      socialLinks = JSON.parse(socialText) as Json;
    } catch {
      invalid = true;
    }
  }
  if (invalid) return null;
  const payload: ProviderPortalPayload = {
    name: text("name"),
    name_zh: text("name_zh"),
    description: text("description"),
    description_zh: text("description_zh"),
    category: text("category"),
    category_zh: text("category_zh"),
    locality: text("locality"),
    region: text("region"),
    service_area: text("service_area"),
    public_phone: text("public_phone"),
    public_email: text("public_email"),
    website_url: text("website_url"),
    logo_url: text("logo_url"),
    cover_image_url: text("cover_image_url"),
    activity_types: activities
      ? activities
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean)
      : null,
    audience_age_min: text("audience_age_min"),
    audience_age_max: text("audience_age_max"),
    social_links: socialLinks,
  };
  if (includeSlug) {
    const slug = text("slug");
    if (slug) payload.slug = slug;
  }
  const initialLocationName = text("initial_location_name");
  if (
    !initialLocationName &&
    ["address_line1", "city", "region", "postal_code", "country"].some((key) =>
      text("initial_location_" + key),
    )
  )
    return null;
  if (!includeSlug && initialLocationName) return null;
  if (includeSlug && initialLocationName) {
    payload.initial_location = {
      name: initialLocationName,
      address_line1: text("initial_location_address_line1"),
      city: text("initial_location_city"),
      region: text("initial_location_region"),
      postal_code: text("initial_location_postal_code"),
      country: text("initial_location_country"),
      is_default: true,
      sort_order: 0,
    };
  }
  if (!activities) delete payload.activity_types;
  return payload;
}
