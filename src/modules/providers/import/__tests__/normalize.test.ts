import { describe, expect, it } from "vitest";

import { normalizeProviderImportRecord } from "../normalize";

describe("Provider import normalization", () => {
  it("normalizes an explicit slug deterministically", () => {
    expect(
      normalizeProviderImportRecord({
        sourceRecordId: "source-1",
        name: " North Star Centre ",
        slug: " North-Star ",
        rawPayload: { name: "North Star Centre" },
      }),
    ).toMatchObject({
      sourceRecordId: "source-1",
      normalizedName: "North Star Centre",
      normalizedSlug: "north-star",
      dedupeKey: "north-star",
      validationErrors: [],
    });
  });

  it("derives a slug and retains structured invalid state", () => {
    expect(
      normalizeProviderImportRecord({
        sourceRecordId: "source-2",
        name: "Little Oaks & Co.",
      }),
    ).toMatchObject({ normalizedSlug: "little-oaks-co" });
    expect(
      normalizeProviderImportRecord({
        sourceRecordId: "source-3",
        name: "",
        rawPayload: ["not-an-object"],
      }).validationErrors,
    ).toEqual(
      expect.arrayContaining([
        "invalid_name",
        "invalid_slug",
        "invalid_raw_payload",
      ]),
    );
  });

  it("derives a deterministic ASCII fallback for Unicode-only names", () => {
    const first = normalizeProviderImportRecord({
      name: "北京儿童艺术中心",
    });
    const second = normalizeProviderImportRecord({
      name: "北京儿童艺术中心",
    });

    expect(first.normalizedSlug).toMatch(/^provider-[0-9a-f]{16}$/u);
    expect(first.normalizedSlug).toBe(second.normalizedSlug);
    expect(first.validationErrors).toEqual([]);
  });

  it("accepts a valid record without an external source ID", () => {
    const result = normalizeProviderImportRecord({ name: "No Source ID" });

    expect(result.sourceRecordId).toBeNull();
    expect(result.validationErrors).toEqual([]);
  });

  it("normalizes catalog facts and rejects an unsafe website URL", () => {
    expect(
      normalizeProviderImportRecord({
        sourceRecordId: "source-4",
        name: "North Star Centre",
        description: "  Family support  ",
        category: "  Community  ",
        locality: "  Toronto  ",
        websiteUrl: "javascript:alert(1)",
      }),
    ).toMatchObject({
      normalizedDescription: "Family support",
      normalizedCategory: "Community",
      normalizedLocality: "Toronto",
      normalizedWebsiteUrl: null,
      validationErrors: ["invalid_website_url"],
    });
  });

  it("normalizes the public profile contract and validates contact data", () => {
    expect(
      normalizeProviderImportRecord({
        sourceRecordId: "source-5",
        name: "Maple Arts Studio",
        nameZh: "枫叶艺术工作室",
        alternateName: "Maple Arts",
        activityTypes: [" Workshops ", "Classes"],
        audienceAgeMin: 3,
        audienceAgeMax: 12,
        publicPhone: "+1 416 555 0100",
        publicEmail: "hello@example.com",
        socialLinks: { instagram: "https://example.com/maple" },
      }),
    ).toMatchObject({
      normalizedNameZh: "枫叶艺术工作室",
      normalizedAlternateName: "Maple Arts",
      normalizedActivityTypes: ["Workshops", "Classes"],
      normalizedAudienceAgeMin: 3,
      normalizedAudienceAgeMax: 12,
      normalizedPublicPhone: "+1 416 555 0100",
      normalizedPublicEmail: "hello@example.com",
      validationErrors: [],
    });
  });

  it("keeps unsafe public contact values private with actionable errors", () => {
    const result = normalizeProviderImportRecord({
      sourceRecordId: "source-6",
      name: "Unsafe Contact Provider",
      publicPhone: "javascript:alert(1)",
      publicEmail: "not-an-email",
      logoUrl: "javascript:alert(1)",
    });
    expect(result.normalizedPublicPhone).toBeNull();
    expect(result.normalizedPublicEmail).toBeNull();
    expect(result.validationErrors).toEqual(
      expect.arrayContaining([
        "invalid_public_phone",
        "invalid_public_email",
        "invalid_logo_url",
      ]),
    );
  });

  it("normalizes the versioned Location projection without trusting identity", () => {
    const result = normalizeProviderImportRecord({
      sourceRecordId: "source-location-1",
      contractVersion: "provider-intake-v1",
      name: "Maple Arts Studio",
      locations: [
        {
          id: "11111111-1111-4111-8111-111111111111",
          name: "Main studio",
          address_line1: "10 Main Street",
          city: "Toronto",
          is_default: true,
          sort_order: 0,
          status: "active",
        },
      ],
    });

    expect(result.validationErrors).toEqual([]);
    expect(result.normalizedLocations).toEqual([
      {
        id: "11111111-1111-4111-8111-111111111111",
        name: "Main studio",
        address_line1: "10 Main Street",
        address_line2: null,
        city: "Toronto",
        region: null,
        postal_code: null,
        country: null,
        is_default: true,
        sort_order: 0,
        status: "active",
      },
    ]);
  });

  it("preserves valid exported Location IDs as non-authoritative provenance", () => {
    const result = normalizeProviderImportRecord({
      sourceRecordId: "source-location-id",
      name: "Duplicate Location Provider",
      locations: [
        {
          id: "22222222-2222-4222-8222-222222222222",
          name: "Main studio",
          city: "Toronto",
        },
        {
          id: "33333333-3333-4333-8333-333333333333",
          name: "Main studio",
          city: "Toronto",
        },
      ],
    });

    expect(result.validationErrors).toEqual([]);
    expect(result.normalizedLocations?.map((location) => location.id)).toEqual([
      "22222222-2222-4222-8222-222222222222",
      "33333333-3333-4333-8333-333333333333",
    ]);
  });

  it("rejects an unsupported contract version and malformed Location", () => {
    const result = normalizeProviderImportRecord({
      sourceRecordId: "source-location-2",
      contractVersion: "provider-intake-v2",
      name: "Invalid Location Provider",
      locations: [{ name: "" }],
    });

    expect(result.validationErrors).toEqual(
      expect.arrayContaining([
        "unsupported_contract_version",
        "invalid_locations",
      ]),
    );
  });
});
