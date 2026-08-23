import { describe, expect, it } from "vitest";
import { parseOccurrencePayload } from "../types";

function form(values: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}

describe("occurrence payloads", () => {
  it("accepts datetime-local wall-clock values with an explicit timezone", () => {
    expect(
      parseOccurrencePayload(
        form({
          starts_at: "2026-03-08T09:00",
          ends_at: "2026-03-08T10:00",
          timezone: "America/New_York",
        }),
      ),
    ).toMatchObject({ timezone: "America/New_York", provenance: "manual" });
  });

  it.each([
    {
      starts_at: "2026-03-08T09:00",
      ends_at: "",
      timezone: "America/New_York",
    },
    {
      starts_at: "not-a-date",
      ends_at: "2026-03-08T10:00",
      timezone: "America/New_York",
    },
    {
      starts_at: "2026-03-08T10:00",
      ends_at: "2026-03-08T09:00",
      timezone: "America/New_York",
    },
  ])("rejects missing, malformed, or reversed time input", (values) => {
    expect(parseOccurrencePayload(form(values))).toBeNull();
  });
});
