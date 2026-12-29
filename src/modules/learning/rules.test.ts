import { it, expect } from "vitest";
import { packAction, canCancel, rulesSchema, describeRules } from "./rules";
const id = "11111111-1111-4111-8111-111111111111";
it("keeps historic bookings on the original terms", () => {
  const original = rulesSchema.parse({});
  expect(original.charge_absent).toBe(false);
  expect(
    canCancel(
      original,
      "2026-10-01T10:00:00Z",
      Date.parse("2026-10-01T10:01:00Z"),
    ),
  ).toBe(true);
  expect(original.validity_days).toBeNull();
});
it("uses the exact UTC cancellation boundary across time zones", () => {
  const r = rulesSchema.parse({ cancel_hours: 2, charge_absent: true });
  const start = "2027-03-14T04:00:00-04:00";
  expect(canCancel(r, start, Date.parse("2027-03-14T05:59:59Z"))).toBe(true);
  expect(canCancel(r, start, Date.parse("2027-03-14T06:00:00Z"))).toBe(false);
  expect(canCancel({ ...r, allow_cancel: false }, start, 0)).toBe(false);
  expect(describeRules(r, true)).toContain("缺席扣 1");
});
it("rejects zero, fractional or mixed grants", () => {
  for (const [action, units, days, allowed] of [
    ["gift", 0, 0, false],
    ["gift", 1, 1, false],
    ["gift", 2, 0, true],
    ["freeze", 2, 0, false],
    ["resume", 0, 0, true],
    ["extend", 0, 2, true],
    ["renew", 1.1, 2, false],
    ["renew", 3, 30, true],
  ]) {
    expect(
      packAction.safeParse({ id, token: id, action, units, days }).success,
    ).toBe(allowed);
  }
  expect(rulesSchema.safeParse({ validity_days: 0 }).success).toBe(false);
  expect(rulesSchema.safeParse({ cancel_hours: -1 }).success).toBe(false);
});
