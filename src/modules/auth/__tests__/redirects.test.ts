import { describe, expect, it } from "vitest";

import { getSafeInternalRedirectPath } from "../redirects";

describe("safe authentication redirects", () => {
  it.each(["/account", "/account?tab=x", "/account/path#fragment"])(
    "accepts %s",
    (value) => expect(getSafeInternalRedirectPath(value)).toBe(value),
  );

  it.each([
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
    "/\\evil.example/path",
    decodeURIComponent("/%5Cevil.example/path"),
    "javascript:alert(1)",
    "",
    null,
    undefined,
  ])("rejects unsafe target %s", (value) =>
    expect(getSafeInternalRedirectPath(value, "/account")).toBe("/account"),
  );
});
