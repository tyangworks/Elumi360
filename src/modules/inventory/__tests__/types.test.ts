import { describe, expect, it } from "vitest";
import { parseInventoryPayload } from "../types";

function form(values: Record<string, string | undefined>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(values))
    if (value !== undefined) data.set(key, value);
  return data;
}

describe("inventory payloads", () => {
  it("accepts only an operator capacity", () => {
    expect(parseInventoryPayload(form({ capacity: "10" }))).toEqual({
      capacity: 10,
    });
    expect(
      parseInventoryPayload(
        form({ capacity: "10", held_count: "2", reserved_count: "1" }),
      ),
    ).toBeNull();
  });

  it.each([
    { capacity: "", held_count: "0" },
    { capacity: "-1", held_count: "0" },
    { capacity: "1.5", held_count: "0" },
  ])("rejects invalid or inconsistent counts", (values) => {
    expect(parseInventoryPayload(form(values))).toBeNull();
  });
});
