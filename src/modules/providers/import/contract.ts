export const PROVIDER_INTAKE_CONTRACT_VERSION = "provider-intake-v1" as const;

export const PROVIDER_INTAKE_BUSINESS_FIELDS = [
  "name",
  "slug",
  "alternate_name",
  "name_zh",
  "description",
  "description_zh",
  "category",
  "category_zh",
  "activity_types",
  "audience_age_min",
  "audience_age_max",
  "locality",
  "region",
  "service_area",
  "public_address",
  "public_phone",
  "public_email",
  "website_url",
  "social_links",
  "logo_url",
  "cover_image_url",
  "locations",
] as const;

export const PROVIDER_INTAKE_SYSTEM_FIELDS = [
  "id",
  "provider_id",
  "location_id",
  "created_at",
  "updated_at",
  "source_key",
  "source_run_id",
  "actor_id",
] as const;

export type CanonicalProviderLocation = Readonly<{
  id?: string;
  name: string;
  address_line1?: string | null;
  address_line2?: string | null;
  city?: string | null;
  region?: string | null;
  postal_code?: string | null;
  country?: string | null;
  is_default?: boolean;
  sort_order?: number;
  status?: "active" | "inactive";
}>;

export function serializeProviderLocations(
  locations: readonly CanonicalProviderLocation[],
): string {
  return JSON.stringify(
    locations.map(({ id, ...location }) => ({
      ...(id ? { id } : {}),
      ...location,
    })),
  );
}
