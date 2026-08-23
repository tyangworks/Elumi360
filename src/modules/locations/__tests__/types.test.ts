import { describe, expect, it } from "vitest";
import { parseLocationPayload } from "../types";

function form(values: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}

describe("location payloads", () => {
  it("trims structured address fields and supports a default", () => {
    expect(
      parseLocationPayload(
        form({
          name: " Main ",
          city: " Toronto ",
          is_default: "on",
          sort_order: "2",
        }),
      ),
    ).toMatchObject({
      name: "Main",
      city: "Toronto",
      is_default: true,
      sort_order: 2,
    });
  });

  it.each(["-1", "100001", "1.5", "not-a-number"])(
    "rejects invalid sort order %s",
    (sort_order) => {
      expect(
        parseLocationPayload(form({ name: "Main", sort_order })),
      ).toBeNull();
    },
  );
});
