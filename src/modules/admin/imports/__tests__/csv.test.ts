import { describe, expect, it } from "vitest";
import { IMPORT_MAX_ROWS, csvCell, parseProviderCsv } from "../csv";

describe("admin Provider CSV workbench", () => {
  it("parses quoted fields, normalizes rows, and reports duplicates", () => {
    const result = parseProviderCsv(
      'source_record_id,name,slug,description\n"r-1","North, Star",north-star,"A \"quoted\" place"\n"r-2",North Star,north-star,Second',
    );
    expect(result.rows[0]?.normalized.normalizedName).toBe("North, Star");
    expect(result.errors).toContain("row_3_duplicate");
    expect(result.fatalErrors).toEqual([]);
  });

  it("keeps row-level duplicate and invalid findings eligible for partial commit", () => {
    const result = parseProviderCsv(
      "source_record_id,name,slug\nvalid-1,Valid Provider,valid-provider\nvalid-1,Valid Provider,valid-provider\ninvalid-1,,",
    );
    expect(result.fatalErrors).toEqual([]);
    expect(result.rows).toHaveLength(3);
    expect(result.errors).toContain("row_3_duplicate");
    expect(result.rows[2]?.normalized.validationErrors).toContain(
      "invalid_name",
    );
  });

  it("rejects unknown mappings, malformed quotes, and formula values safely", () => {
    expect(parseProviderCsv("name,unknown\nA,B").errors).toContain(
      "unknown_mapping",
    );
    expect(parseProviderCsv('source_record_id,name\n"r-1,A').errors).toContain(
      "row_2_malformed",
    );
    expect(csvCell("=2+2")).toBe("'=2+2");
    expect(csvCell("a,b")).toBe('"a,b"');
  });

  it("maps aliases and requires an explicit mapping for ambiguous columns", () => {
    const mapped = parseProviderCsv(
      "provider_name,website\nAlias Provider,https://example.test",
      {
        provider_name: "name",
        website: "website_url",
      },
    );
    expect(mapped.fatalErrors).toEqual([]);
    expect(mapped.rows[0]?.normalized.normalizedName).toBe("Alias Provider");
    expect(
      parseProviderCsv("contact,name\nhello,Example").fatalErrors,
    ).toContain("unknown_mapping");
    expect(
      parseProviderCsv("contact,name\nhello,Example", {
        contact: "public_email",
      }).fatalErrors,
    ).toEqual([]);
  });

  it("accepts the stable Provider export header contract", () => {
    const headers =
      "id,source_record_id,source_url,source_key,source_run_id,slug,name,name_zh,alternate_name,description,description_zh,category,category_zh,locality,region,service_area,public_address,public_phone,public_email,website_url,activity_types,audience_age_min,audience_age_max,social_links,logo_url,cover_image_url,status,created_at,updated_at";
    const values = [
      "provider-1",
      "provider-1",
      "https://example.test/source",
      "local-crawler",
      "run-1",
      "example-provider",
      "Example Provider",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "active",
      "2026-01-01T00:00:00Z",
      "2026-01-02T00:00:00Z",
    ];
    const exported = `${headers}\n${values.join(",")}`;
    const preview = parseProviderCsv(exported);
    expect(preview.errors).toEqual([]);
    expect(preview.rows[0]?.normalized.sourceRecordId).toBe("provider-1");
  });

  it("accepts provider-intake-v1 Location JSON from an export", () => {
    const preview = parseProviderCsv(
      [
        "contract_version,source_record_id,name,locations",
        'provider-intake-v1,provider-1,Example Provider,"[{""name"":""Main studio"",""city"":""Toronto""}]"',
      ].join("\n"),
    );

    expect(preview.errors).toEqual([]);
    expect(preview.rows[0]?.normalized.normalizedLocations).toEqual([
      {
        name: "Main studio",
        address_line1: null,
        address_line2: null,
        city: "Toronto",
        region: null,
        postal_code: null,
        country: null,
      },
    ]);
  });

  it("accepts a valid CSV row without an external source ID", () => {
    const preview = parseProviderCsv("name,slug\nFirst-party Provider,");

    expect(preview.errors).toEqual([]);
    expect(preview.rows[0]?.normalized.sourceRecordId).toBeNull();
    expect(preview.rows[0]?.normalized.validationErrors).toEqual([]);
  });

  it("accepts exactly the supported row limit and rejects the first excess row", () => {
    const header = "source_record_id,name,slug";
    const rows = Array.from(
      { length: IMPORT_MAX_ROWS },
      (_, index) => `row-${index},Provider ${index},provider-${index}`,
    );
    const atLimit = parseProviderCsv([header, ...rows].join("\n"));
    expect(atLimit.fatalErrors).toEqual([]);
    expect(atLimit.rows).toHaveLength(IMPORT_MAX_ROWS);

    const overLimit = parseProviderCsv(
      [header, ...rows, "row-over,Provider Over,provider-over"].join("\n"),
    );
    expect(overLimit.fatalErrors).toEqual(["too_many_rows"]);
    expect(overLimit.rows).toHaveLength(0);
    expect(overLimit.rowErrors).toEqual([]);
  });
});
