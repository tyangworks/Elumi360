import { describe, expect, it } from "vitest";

import { parseSignInPayload, parseSignUpPayload } from "../validation";

describe("auth validation", () => {
  it("normalizes email whitespace but preserves password whitespace", () => {
    const result = parseSignUpPayload({
      email: "  user@example.com  ",
      password: " passphrase ",
      confirmPassword: " passphrase ",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.email).toBe("user@example.com");
      expect(result.data.password).toBe(" passphrase ");
    }
  });

  it("rejects weak and mismatched sign-up credentials", () => {
    const result = parseSignUpPayload({
      email: "not-an-email",
      password: "short",
      confirmPassword: "different",
    });
    expect(result.success).toBe(false);
  });

  it("requires a non-empty sign-in password", () => {
    const result = parseSignInPayload({
      email: "user@example.com",
      password: "",
    });
    expect(result.success).toBe(false);
  });
});
