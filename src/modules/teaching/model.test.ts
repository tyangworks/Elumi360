import { describe, it, expect } from "vitest";
import { operation, lessonError } from "./model";
const base = {
  id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
  expected: "revision",
};
describe("teaching operations", () => {
  it.each(["leave", "withdraw", "clear", "decline"])(
    "allows %s without client identity",
    (action) => {
      expect(operation.safeParse({ ...base, action }).success).toBe(true);
      expect(
        operation.safeParse({ ...base, action, teacher_id: base.id }).success,
      ).toBe(false);
    },
  );
  it.each(["assign", "lead"])(
    "requires a campus authorization for %s",
    (action) => {
      expect(operation.safeParse({ ...base, action }).success).toBe(false);
      expect(
        operation.safeParse({ ...base, action, target: base.id }).success,
      ).toBe(true);
    },
  );
  it("rejects inverted times and offset timestamps", () => {
    const move = {
      ...base,
      action: "move",
      start: "2027-02-02T10:00",
      end: "2027-02-02T11:00",
    };
    expect(operation.safeParse(move).success).toBe(true);
    expect(operation.safeParse({ ...move, end: move.start }).success).toBe(
      false,
    );
    expect(
      operation.safeParse({ ...move, start: move.start + "Z" }).success,
    ).toBe(false);
  });
  it("requires previous attendance and enrollment reference", () => {
    const mark = {
      ...base,
      action: "present",
      target: base.id,
      previous: "unmarked",
    };
    expect(operation.safeParse(mark).success).toBe(true);
    expect(operation.safeParse({ ...mark, previous: undefined }).success).toBe(
      false,
    );
    expect(operation.safeParse({ ...mark, target: "" }).success).toBe(false);
  });
  it.each([
    ["P0022", "credits"],
    ["23P01", "overlap"],
    ["42501", "denied"],
    ["40001", "stale"],
    ["40P01", "stale"],
    ["P0001", "invalid"],
  ])("maps %s without exposing database errors", (code, message) =>
    expect(lessonError(code)).toBe(message),
  );
});
