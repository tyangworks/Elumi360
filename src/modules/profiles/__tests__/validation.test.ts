import { describe, expect, it } from "vitest";

import { parseProfileUpdatePayload } from "../validation";

describe("profile validation", () => {
  it("rejects invalid fields and owner IDs in private addresses", () => {
    for (const address of [
      { id: "someone" },
      { postal_code: "x".repeat(21) },
      { city: "A\nB" },
      { country: 34 },
    ]) {
      expect(
        parseProfileUpdatePayload({ displayName: "Name", address }).success,
      ).toBe(false);
    }
  });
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

  it("validates the minimal account profile fields", () => {
    const result = parseProfileUpdatePayload({
      displayName: "Name",
      contactPhone: " +1 (416) 555-0100 ",
      preferredLanguage: "zh",
      timezone: "America/Toronto",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.contactPhone).toBe("+1 (416) 555-0100");
      expect(result.data.preferredLanguage).toBe("zh");
      expect(result.data.timezone).toBe("America/Toronto");
    }
  });

  it("rejects invalid phone and timezone values", () => {
    expect(
      parseProfileUpdatePayload({
        displayName: "Name",
        contactPhone: "not-a-phone",
        preferredLanguage: "en",
        timezone: "Not/AZone",
      }).success,
    ).toBe(false);
  });
});
