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
});
