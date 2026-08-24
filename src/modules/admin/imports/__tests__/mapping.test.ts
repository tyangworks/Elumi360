import { describe, expect, it } from "vitest";
import { mappingNeedsDecision, suggestProviderCsvMappings } from "../mapping";

describe("Provider import mapping", () => {
  it("suggests aliases and protects system provenance fields", () => {
    const suggestions = suggestProviderCsvMappings([
      "provider_name",
      "source_run_id",
      "mystery",
    ]);
    expect(suggestions).toEqual([
      { header: "provider_name", target: "name", confidence: "high" },
      { header: "source_run_id", target: null, confidence: "system" },
      { header: "mystery", target: null, confidence: "unknown" },
    ]);
    expect(mappingNeedsDecision(suggestions, {})).toBe(true);
    expect(mappingNeedsDecision(suggestions, { mystery: null })).toBe(false);
  });
});
