import { it, expect } from "vitest";
import { stage, warning, metrics } from "./model";
const trial = {
  trial: true,
  mark: null,
  status: "confirmed",
  booked: "2027-01-01",
};
const attended = { ...trial, mark: "present" };
const regular = { ...trial, trial: false, booked: "2027-01-02" };
it("does not treat invitations, cancellations or no-shows as conversions", () => {
  expect(stage([])).toBe("inactive");
  expect(stage([{ ...trial, mark: "unmarked" }])).toBe("trial");
  expect(stage([trial])).toBe("trial");
  expect(stage([attended])).toBe("attended");
  expect(stage([attended, { ...regular, status: "cancelled" }])).toBe(
    "attended",
  );
  expect(stage([{ ...trial, mark: "absent" }, regular])).toBe("regular");
  expect(stage([regular, { ...attended, mark: "late" }])).toBe("converted");
  expect(stage([regular, { ...attended, booked: "2027-01-03" }])).toBe(
    "regular",
  );
});
it("distinguishes held lessons from consumption and respects zero thresholds", () => {
  const p = {
    name: "Music",
    zh: null,
    units: 2,
    used: 1,
    booked: 1,
    days: null,
    expiry: null,
    frozen: false,
  };
  const r = { revision: "1", days_left: 0, low_units: 0 };
  expect(warning(p, null)).toBeNull();
  expect(warning(p, r)).toBeNull();
  expect(warning({ ...p, used: 2 }, r)).toBe("low");
  expect(warning({ ...p, days: -1 }, r)).toBe("expired");
  expect(warning({ ...p, days: -1, frozen: true }, r)).toBe("frozen");
});

it("counts trial students once across reschedules, separating attendance and renewal totals", () => {
  const base = {
    id: "a",
    slot: "a",
    course: "Art",
    campus: null,
    zh: null,
    time: "2026-12-01",
  };
  const one = {
    id: "1",
    name: "A",
    packs: [],
    lessons: [
      { ...base, ...trial, status: "cancelled" },
      { ...base, ...attended },
      { ...base, ...attended },
      { ...base, ...regular, mark: "late" },
    ],
  };
  const two = { ...one, id: "2", lessons: [{ ...base, ...attended }] };
  expect(
    metrics({
      families: [
        { id: "family", inquiries: [], events: [], students: [one, two] },
      ],
      renewals: [
        {
          pack: "p",
          name: "Art",
          zh: null,
          child: "1",
          at: "2026-12-20",
          added: 3,
        },
      ],
    }),
  ).toEqual({
    inquiries: 0,
    tried: 2,
    converted: 1,
    rate: "50%",
    attendance: 1,
    renewals: 1,
    units: 3,
  });
  expect(metrics({ families: [], renewals: [] }).rate).toBe("—");
});
