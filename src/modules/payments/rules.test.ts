import { expect, it } from "vitest";
import { parseRule } from "./rules";

function parse(rate: string, months: string, start = "", scope = "global") {
  const data = new FormData();
  for (const [key, value] of Object.entries({
    scope,
    rate,
    months,
    start,
    revision: "1",
  }))
    data.set(key, value);
  return parseRule(data);
}
it("converts percent to basis points and accepts a three-month window", () => {
  expect(parse("10.25", "3", "2027-01-31")).toMatchObject({
    p_bps: 1025,
    p_months: 3,
    p_start: "2027-01-31",
  });
});
it("distinguishes zero from inherited values independently", () => {
  const id = "64151681-5ecd-460c-8966-c9587e085501";
  expect(parse("inherit", "0", "", id)).toMatchObject({
    p_bps: -1,
    p_months: 0,
  });
  expect(parse("0", "inherit", "", id)).toMatchObject({
    p_bps: 0,
    p_months: -1,
  });
});
it.each([
  ["inherit", "0", ""],
  ["10", "inherit", ""],
  ["10", "3", "2027-02-29"],
  ["10", "0", "2027-02-01"],
  ["50.01", "0", ""],
  ["-1", "0", ""],
  ["0.001", "0", ""],
  ["10", "1.5", ""],
])("rejects invalid configuration %s %s %s", (rate, months, start) => {
  expect(parse(rate, months, start)).toBeNull();
});
