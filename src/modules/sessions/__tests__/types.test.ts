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
        recurrence_weekdays: "monday",
      }),
    );
    expect(result?.slug).toBe("spring-cohort");
    expect(result?.recurrence).toEqual({
      frequency: "weekly",
      interval: 1,
      max_occurrences: 12,
      weekdays: ["monday"],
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

  it("accepts business schedule inputs without requiring a stable slug", () => {
    const data = new FormData();
    data.set("title_en", "Morning class");
    data.set("title_zh", "上午班");
    data.set("recurrence_frequency", "weekly");
    data.set("start_time", "09:00");
    data.set("end_time", "10:30");
    data.append("recurrence_weekdays", "monday");
    data.append("recurrence_weekdays", "wednesday");
    const result = parseSessionPayload(data);
    expect(result?.slug).toBeNull();
    expect(result?.recurrence).toMatchObject({
      frequency: "weekly",
      weekdays: ["monday", "wednesday"],
      start_time: "09:00",
      end_time: "10:30",
    });
  });

  it("rejects a weekly schedule without a weekday or an inverted time range", () => {
    const weekly = form({
      title_en: "Morning",
      title_zh: "上午",
      recurrence_frequency: "weekly",
    });
    expect(parseSessionPayload(weekly)).toBeNull();
    const inverted = form({
      title_en: "Morning",
      title_zh: "上午",
      start_time: "11:00",
      end_time: "10:00",
    });
    expect(parseSessionPayload(inverted)).toBeNull();
  });
});
