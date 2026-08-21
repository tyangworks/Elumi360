import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
import { normalizeProviderSearchParams } from "./page";

describe("provider directory search parameter normalization", () => {
  it("rejects repeated q and page values to safe defaults", () => {
    expect(
      normalizeProviderSearchParams({ q: ["a", "b"], page: ["2", "3"] }),
    ).toEqual({ search: undefined, page: undefined });
  });

  it("preserves single string values for the existing directory parser", () => {
    expect(
      normalizeProviderSearchParams({
        q: " North ",
        page: "2",
        category: "Care",
        locality: "Toronto",
      }),
    ).toEqual({
      search: " North ",
      page: "2",
      category: "Care",
      locality: "Toronto",
    });
  });
});
