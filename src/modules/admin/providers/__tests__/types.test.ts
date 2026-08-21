import { describe, expect, it } from "vitest";

import { parseAdminProviderPayload, parseAdminProviderQuery } from "../types";

describe("admin Provider query parsing", () => {
  it("bounds search, status, and page inputs", () => {
    expect(parseAdminProviderQuery("  North ", "inactive", "2")).toEqual({
      query: "North",
      status: "inactive",
      page: 2,
      sort: "updated_desc",
    });
    expect(parseAdminProviderQuery("x".repeat(200), "draft", "-1")).toEqual({
      query: "x".repeat(80),
      status: "",
      page: 1,
      sort: "updated_desc",
    });
  });

  it("parses the complete public profile and rejects unsafe values", () => {
    const result = parseAdminProviderPayload({
      slug: "north-star",
      name: "North Star",
      category_zh: "艺术",
      activity_types: "Classes, Camps",
      audience_age_min: "3",
      audience_age_max: "12",
      social_links: '{"instagram":"https://example.com/north"}',
    });
    expect(result).toMatchObject({ ok: true });
    expect(
      parseAdminProviderPayload({ slug: "bad slug", name: "Bad" }),
    ).toEqual({ ok: false, error: "invalid" });
    expect(
      parseAdminProviderPayload({
        slug: "safe",
        name: "Unsafe",
        website_url: "javascript:alert(1)",
      }),
    ).toEqual({ ok: false, error: "invalid" });
    expect(
      parseAdminProviderPayload({
        slug: "unsafe-social",
        name: "Unsafe social",
        social_links: '{"other":"https://example.com"}',
      }),
    ).toEqual({ ok: false, error: "invalid" });
    expect(
      parseAdminProviderPayload({
        slug: "unsafe-social-url",
        name: "Unsafe social URL",
        social_links: '{"instagram":"javascript:alert(1)"}',
      }),
    ).toEqual({ ok: false, error: "invalid" });
    expect(
      parseAdminProviderPayload({
        slug: "bad-activity",
        name: "Bad activity",
        activity_types: `Valid, ${"x".repeat(121)}`,
      }),
    ).toEqual({ ok: false, error: "invalid" });
  });
});
