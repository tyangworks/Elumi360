import { describe, expect, it } from "vitest";
import { currentBirthYear, familyChildSchema } from "../types";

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
    expect(familyChildSchema.safeParse({ display_name: "   " }).success).toBe(
      false,
    );
    expect(
      familyChildSchema.safeParse({ display_name: "Leo", birth_year: "1800" })
        .success,
    ).toBe(false);
  });
});

it("checks Toronto New Year and rejects future and malformed years", () => {
  expect(currentBirthYear(new Date("2036-01-01T04:59:59Z"))).toBe(2035);
  expect(currentBirthYear(new Date("2036-01-01T05:00:00Z"))).toBe(2036);
  const valid = (birth_year: string) =>
    familyChildSchema.safeParse({ display_name: "QA", birth_year }).success;
  expect(valid("")).toBe(true);
  expect(valid(String(currentBirthYear()))).toBe(true);
  for (const year of [String(currentBirthYear() + 1), "2e3", "2001.0", "0x7d0"])
    expect(valid(year)).toBe(false);
});
