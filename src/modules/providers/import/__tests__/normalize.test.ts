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
});
