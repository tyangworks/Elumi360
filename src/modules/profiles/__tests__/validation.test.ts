import { describe, expect, it } from "vitest";

import { parseProfileUpdatePayload } from "../validation";

describe("profile validation", () => {
  it("accepts and preserves Unicode display names", () => {
    const result = parseProfileUpdatePayload({ displayName: "  Elumi 用户  " });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.displayName).toBe("Elumi 用户");
  });

  it("normalizes blank input to null", () => {
    const result = parseProfileUpdatePayload({ displayName: "   " });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.displayName).toBeNull();
  });

  it("accepts 80 characters and rejects longer or control-containing values", () => {
    expect(
      parseProfileUpdatePayload({ displayName: "a".repeat(80) }).success,
    ).toBe(true);
    expect(
      parseProfileUpdatePayload({ displayName: "a".repeat(81) }).success,
    ).toBe(false);
    expect(
      parseProfileUpdatePayload({ displayName: "safe\nname" }).success,
    ).toBe(false);
  });

  it("does not accept a client-selected owner", () => {
    const result = parseProfileUpdatePayload({
      displayName: "Name",
      id: "other-user",
    });
    expect(result.success).toBe(false);
  });
});
