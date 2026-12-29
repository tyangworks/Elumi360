import { it, expect } from "vitest";
import { rate, totals, type Report } from "./model";
const lesson: Report["classes"][number] = {
  id: "one",
  teacher: "teacher1",
  name: "Kim",
  minutes: 45,
  started: true,
  pending: false,
  mark: "unmarked",
  token: "t",
  missing: 0,
  present: 4,
  used: 2,
  place: "North",
  en: "Music",
  zh: null,
  time: "10:00",
};
it("does not infer instructor attendance from student attendance or scheduled time", () => {
  const result = totals([
    lesson,
    { ...lesson, started: false },
    { ...lesson, teacher: null },
  ]);
  expect(result.team.size).toBe(1);
  expect(result.team.get("teacher1")).toMatchObject({
    count: 2,
    missing: 1,
    minutes: 90,
    credited: 0,
    attended: 0,
  });
  expect(result.used).toBe(6);
  expect(result.present).toBe(12);
});
it("keeps same-name instructors separate and counts a late mark only once", () => {
  const result = totals([
    { ...lesson, mark: "late" },
    { ...lesson, mark: "absent" },
    { ...lesson, teacher: "teacher2", mark: "present" },
  ]);
  expect(result.team.get("teacher1")).toMatchObject({
    count: 2,
    attended: 1,
    late: 1,
    absent: 1,
    credited: 45,
    missing: 0,
  });
  expect(result.team.get("teacher2")?.attended).toBe(1);
});
it("distinguishes zero conversion from a missing cohort", () => {
  expect(rate(0, 0)).toBe("—");
  expect(rate(0, 2)).toBe("0%");
  expect(rate(2, 3)).toBe("67%");
});
