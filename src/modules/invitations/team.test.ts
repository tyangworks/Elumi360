import { describe, it, expect } from "vitest";
import { createInvitationSchema } from "./types";
import { businessTarget, authLink } from "@/modules/auth/redirects";
const base = {
  provider_id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
  email: "coach@example.org",
};
describe("Team access", () => {
  it.each([
    ["teacher", base.provider_id, true],
    ["teacher", null, false],
    ["teacher", "wrong", false],
    ["staff", base.provider_id, false],
    ["staff", null, true],
    ["owner", null, false],
  ])("validates %s with campus %s", (role, campus, ok) => {
    expect(
      createInvitationSchema.safeParse({
        ...base,
        role,
        teacher_location_id: campus,
      }).success,
    ).toBe(ok);
  });
  it("keeps an invitation in provider sign-in and sign-up", () => {
    const path = "/invitations/example";
    expect(authLink("/sign-in", path)).toBe(
      "/provider/sign-in?next=%2Finvitations%2Fexample",
    );
    expect(authLink("/sign-up", path)).toBe(
      "/provider/sign-up?next=%2Finvitations%2Fexample",
    );
    expect(businessTarget("//other.example/invitations/abc")).toBe("/provider");
  });
});
