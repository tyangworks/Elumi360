import { describe, expect, it } from "vitest";
import { parseSessionPayload } from "../types";

function form(values: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}

describe("session payload parsing", () => {
  it("normalizes valid bounded session input", () => {
    const result = parseSessionPayload(
      form({
        slug: "spring-cohort",
        title_en: "Spring cohort",
        title_zh: "春季班",
        starts_on: "2026-01-01",
        ends_on: "2026-03-31",
        recurrence_frequency: "weekly",
        recurrence_interval: "1",
        recurrence_max_occurrences: "12",
      }),
    );
    expect(result?.slug).toBe("spring-cohort");
    expect(result?.recurrence).toEqual({
      frequency: "weekly",
      interval: 1,
      max_occurrences: 12,
    });
  });

  it("rejects unbounded or invalid recurrence definitions", () => {
    expect(
      parseSessionPayload(
        form({
          slug: "spring",
          title_en: "Spring",
          title_zh: "春季",
          recurrence_frequency: "daily",
        }),
      ),
    ).toBeNull();
    expect(
      parseSessionPayload(
        form({
          slug: "spring",
          title_en: "Spring",
          title_zh: "春季",
          recurrence_frequency: "weekly",
          recurrence_max_occurrences: "53",
        }),
      ),
    ).toBeNull();
  });

  it("rejects inverted dates", () => {
    expect(
      parseSessionPayload(
        form({
          slug: "spring",
          title_en: "Spring",
          title_zh: "春季",
          starts_on: "2026-04-01",
          ends_on: "2026-03-01",
        }),
      ),
    ).toBeNull();
  });
});
