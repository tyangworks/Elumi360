import { describe, expect, it } from "vitest";

import { parseProviderSlug } from "../types";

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
