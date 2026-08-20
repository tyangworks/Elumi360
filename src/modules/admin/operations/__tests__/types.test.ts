import { describe, expect, it } from "vitest";

import { parseAdminOperationId, parseClaimDecision } from "../types";

describe("admin operation input parsing", () => {
  it("accepts UUIDs and rejects malformed identifiers", () => {
    expect(
      parseAdminOperationId("  123e4567-e89b-12d3-a456-426614174000 "),
    ).toBe("123e4567-e89b-12d3-a456-426614174000");
    expect(parseAdminOperationId("record-1")).toBeNull();
  });

  it("accepts only approve or reject decisions", () => {
    expect(parseClaimDecision(" APPROVE ")).toBe("approve");
    expect(parseClaimDecision("reject")).toBe("reject");
    expect(parseClaimDecision("publish")).toBeNull();
  });
});
