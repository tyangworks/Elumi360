import { describe, expect, it } from "vitest";
import { parseInventoryPayload } from "../types";

function form(values: Record<string, string | undefined>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(values))
    if (value !== undefined) data.set(key, value);
  return data;
}

describe("inventory payloads", () => {
  it("accepts bounded persisted counts", () => {
    expect(
      parseInventoryPayload(
        form({ capacity: "10", held_count: "2", reserved_count: "1" }),
      ),
    ).toEqual({
      capacity: 10,
      held_count: 2,
      reserved_count: 1,
      confirmed_count: 0,
    });
  });

  it.each([
    { capacity: "", held_count: "0" },
    { capacity: "4", held_count: "3", reserved_count: "2" },
    { capacity: "-1", held_count: "0" },
    { capacity: "1.5", held_count: "0" },
  ])("rejects invalid or inconsistent counts", (values) => {
    expect(parseInventoryPayload(form(values))).toBeNull();
  });
});
