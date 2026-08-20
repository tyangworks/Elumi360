import { describe, expect, it } from "vitest";

import { parsePlatformRole } from "../platform-role";

describe("platform role validation", () => {
  it("accepts admin", () => {
    expect(parsePlatformRole("admin")).toBe("admin");
  });

  it.each(["", "member", "Admin", null, undefined])("rejects %s", (value) => {
    expect(() => parsePlatformRole(value)).toThrow("Invalid platform role.");
  });
});
