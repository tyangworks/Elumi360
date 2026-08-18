import { describe, expect, it } from "vitest";

import {
  signInPayloadFromFormData,
  signUpPayloadFromFormData,
} from "../payload";

function form(values: Record<string, string>) {
  const result = new FormData();
  Object.entries(values).forEach(([key, value]) => result.append(key, value));
  return result;
}

describe("auth form payload extraction", () => {
  it("extracts only the sign-up fields and safe-next input", () => {
    expect(
      signUpPayloadFromFormData(
        form({
          email: "user@example.com",
          password: " passphrase ",
          confirmPassword: " passphrase ",
          next: "/account?tab=security",
          ignored: "not forwarded",
        }),
      ),
    ).toEqual({
      email: "user@example.com",
      password: " passphrase ",
      confirmPassword: " passphrase ",
      next: "/account?tab=security",
    });
  });

  it("extracts only the sign-in fields and omits an empty next value", () => {
    expect(
      signInPayloadFromFormData(
        form({
          email: "user@example.com",
          password: " passphrase ",
          next: "",
          ignored: "not forwarded",
        }),
      ),
    ).toEqual({
      email: "user@example.com",
      password: " passphrase ",
      next: undefined,
    });
  });
});
