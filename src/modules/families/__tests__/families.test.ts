import { describe, expect, it } from "vitest";
import { familyChildSchema } from "../types";

describe("family child validation", () => {
  it("accepts valid child profile", () => {
    const res = familyChildSchema.safeParse({
      display_name: "Maya",
      birth_year: "2018",
      allergies_notes: "Peanuts",
      emergency_contact_name: "Alex",
      emergency_contact_phone: "416-555-0199",
    });
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.birth_year).toBe(2018);
    }
  });

  it("rejects empty name or invalid birth year", () => {
    expect(
      familyChildSchema.safeParse({ display_name: "   " }).success,
    ).toBe(false);
    expect(
      familyChildSchema.safeParse({ display_name: "Leo", birth_year: "1800" })
        .success,
    ).toBe(false);
  });
});
