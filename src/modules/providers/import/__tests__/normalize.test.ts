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
});
