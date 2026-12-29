import { expect, it } from "vitest";
import { parsePrice } from "./offer";
import { parseProgramPayload } from "./types";
import { parseSessionPayload } from "../sessions/types";
function fields(price: string, kind = "trial") {
  const data = new FormData();
  for (const [k, v] of Object.entries({
    amount: price,
    currency: "CAD",
    activity_category_id: "category",
    title_en: "Music",
    title_zh: "音乐",
    course_kind: kind,
  }))
    data.set(k, v);
  return data;
}
it("distinguishes inheritance, free enrollment and cents", () => {
  expect(parsePrice(fields(""))?.price_cents).toBeNull();
  expect(parseProgramPayload(fields("89.90"))).toMatchObject({
    course_kind: "trial",
    price_cents: 8990,
    currency: "CAD",
  });
  expect(parseSessionPayload(fields("0"))?.price_cents).toBe(0);
  expect(parseSessionPayload(fields("0.07"))?.price_cents).toBe(7);
  expect(parseSessionPayload(fields(""))?.price_cents).toBeNull();
});
it.each(["-1", "5.678", "1e4", "Infinity", "1000000.01", "abc"])(
  "rejects invalid fee %s",
  (amount) => expect(parsePrice(fields(amount))).toBeNull(),
);
it("requires positive whole pack sizes and rejects unknown formats", () => {
  const d = fields("100", "pack");
  expect(parseProgramPayload(d)).toBeNull();
  d.set("pack_size", "1.5");
  expect(parseProgramPayload(d)).toBeNull();
  d.set("pack_size", "8");
  expect(parseProgramPayload(d)?.pack_size).toBe(8);
  expect(parseProgramPayload(fields("0", "unknown"))).toBeNull();
});
