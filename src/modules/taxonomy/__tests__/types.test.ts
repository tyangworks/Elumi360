import { describe, expect, it } from "vitest";

import {
  parseTaxonomyAlias,
  parseTaxonomyCode,
  parseTaxonomyId,
  parseTaxonomyLabel,
  parseTaxonomySlug,
  parseTaxonomySortOrder,
  isExactTaxonomyMatch,
  normalizeTaxonomyMatchValue,
  generateTaxonomyIdentifiers,
} from "../types";

describe("taxonomy input boundaries", () => {
  it("normalizes governed codes and slugs without accepting unsafe values", () => {
    expect(parseTaxonomyCode("  CHILD_CARE ")).toBe("child_care");
    expect(parseTaxonomySlug("Music & Arts")).toBeNull();
    expect(parseTaxonomySlug("music-arts")).toBe("music-arts");
    expect(parseTaxonomyCode("child-care")).toBeNull();
  });

  it("bounds labels, aliases, sort order, and UUID identifiers", () => {
    expect(parseTaxonomyLabel("  Activity  ")).toBe("Activity");
    expect(parseTaxonomyAlias(" ")).toBeNull();
    expect(parseTaxonomySortOrder("20")).toBe(20);
    expect(parseTaxonomySortOrder("20.5")).toBeNull();
    expect(parseTaxonomyId("00000000-0000-4000-8000-000000000000")).toBe(
      "00000000-0000-4000-8000-000000000000",
    );
    expect(parseTaxonomyId("not-an-id")).toBeNull();
  });

  it("matches legacy values only against exact canonical labels or aliases", () => {
    const canonical = {
      code: "child_care",
      slug: "child-care",
      name_en: "Child Care",
      name_zh: "儿童照护",
    };
    expect(normalizeTaxonomyMatchValue(" Child Care ")).toBe("child care");
    expect(isExactTaxonomyMatch("child-care", canonical)).toBe(true);
    expect(isExactTaxonomyMatch("daycare", canonical, ["Daycare"])).toBe(true);
    expect(
      isExactTaxonomyMatch("child care plus", canonical, ["daycare"]),
    ).toBe(false);
  });

  it("generates stable ASCII identifiers without trusting ordinary client input", () => {
    expect(
      generateTaxonomyIdentifiers("Café & Arts", "艺术", "category"),
    ).toEqual({
      codeBase: "cafe_arts",
      slugBase: "cafe-arts",
    });
    const unicodeOnly = generateTaxonomyIdentifiers(
      "儿童照护",
      "儿童照护",
      "type",
    );
    expect(unicodeOnly.codeBase).toMatch(/^type_taxonomy_[a-z0-9]+$/u);
    expect(unicodeOnly.slugBase).toMatch(/^type-taxonomy-[a-z0-9]+$/u);
  });
});
