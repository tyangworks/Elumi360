import { describe, expect, it } from "vitest";

import { parseProviderDirectoryQuery, parseProviderSlug } from "../types";
import { isValidProviderPortalPayload, providerPortalPayload } from "../portal";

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

describe("provider management payloads", () => {
  it("requires a slug for creation but permits profile edits without one", () => {
    const profile = { name: "North Star" };
    expect(isValidProviderPortalPayload(profile)).toBe(false);
    expect(isValidProviderPortalPayload(profile, { requireSlug: false })).toBe(
      true,
    );
  });

  it("does not send the system-managed slug during an edit", () => {
    const data = new FormData();
    data.set("slug", "attempted-change");
    data.set("name", "North Star");
    const payload = providerPortalPayload(data, { includeSlug: false });
    expect(payload?.name).toBe("North Star");
    expect(payload).not.toHaveProperty("slug");
    expect(payload).not.toHaveProperty("public_address");
  });
});
