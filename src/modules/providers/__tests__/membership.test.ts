import { describe, expect, it } from "vitest";

import { parseProviderId, parseProviderMembershipRole } from "../membership";

describe("provider membership types", () => {
  it("accepts only UUID Provider identities", () => {
    expect(parseProviderId("  123e4567-e89b-12d3-a456-426614174000 ")).toBe(
      "123e4567-e89b-12d3-a456-426614174000",
    );
    expect(parseProviderId("provider-1")).toBeNull();
  });

  it("accepts only domain membership roles", () => {
    expect(parseProviderMembershipRole("owner")).toBe("owner");
    expect(parseProviderMembershipRole("staff")).toBe("staff");
    expect(parseProviderMembershipRole("admin")).toBeNull();
  });
});
