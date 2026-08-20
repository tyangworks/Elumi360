import { describe, expect, it } from "vitest";

import { parseProviderClaimProviderId } from "../types";

describe("provider claim types", () => {
  it("accepts only UUID Provider identities", () => {
    expect(
      parseProviderClaimProviderId("  123e4567-e89b-12d3-a456-426614174000 "),
    ).toBe("123e4567-e89b-12d3-a456-426614174000");
    expect(parseProviderClaimProviderId("north-star")).toBeNull();
  });
});
