import { describe, expect, it } from "vitest";

import { parseProviderDirectoryQuery, parseProviderSlug } from "../types";

describe("provider slug", () => {
  it("normalizes valid slugs", () => {
    expect(parseProviderSlug("  North-Star  ")).toBe("north-star");
  });

  it.each([
    "",
    "hello world",
    "../private",
    "hello/there",
    "ümlaut",
    "a".repeat(121),
    null,
    42,
  ])("rejects unsafe or invalid slug %p", (value) => {
    expect(parseProviderSlug(value)).toBeNull();
  });
});

describe("provider directory query", () => {
  it("trims and bounds searches and defaults invalid pages", () => {
    expect(
      parseProviderDirectoryQuery("  North Star  ", "3", " Care ", " Toronto "),
    ).toEqual({
      search: "North Star",
      category: "Care",
      locality: "Toronto",
      page: 3,
    });
    expect(parseProviderDirectoryQuery("x".repeat(100), "-1")).toEqual({
      search: "x".repeat(80),
      category: "",
      locality: "",
      page: 1,
    });
    expect(parseProviderDirectoryQuery("", "1001").page).toBe(1);
  });
});
