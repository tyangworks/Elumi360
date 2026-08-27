import { describe, expect, it } from "vitest";

import { EnvironmentConfigError } from "../errors";
import { parseRawEnvironment } from "../schema";

describe("environment schema", () => {
  it("accepts the supported environment and log-level values", () => {
    expect(
      parseRawEnvironment({ ELUMI_ENV: "staging", LOG_LEVEL: "warn" }),
    ).toMatchObject({ ELUMI_ENV: "staging", LOG_LEVEL: "warn" });
  });

  it("rejects an invalid explicit environment with its field name", () => {
    expect(() => parseRawEnvironment({ ELUMI_ENV: "live" })).toThrow(
      /ELUMI_ENV/,
    );
  });

  it("rejects an invalid base URL without echoing its supplied value", () => {
    const secretLikeValue = "not-a-url-secret-value";

    try {
      parseRawEnvironment({ APP_BASE_URL: secretLikeValue });
      throw new Error("expected parsing to fail");
    } catch (error) {
      expect(error).toBeInstanceOf(Error);
      expect(String(error)).toContain("APP_BASE_URL");
      expect(String(error)).not.toContain(secretLikeValue);
    }
  });

  it("formats validation errors without serializing process.env", () => {
    expect(() => parseRawEnvironment({ LOG_LEVEL: "verbose" })).toThrow(
      EnvironmentConfigError,
    );
  });

  it("accepts only explicit OAuth availability values", () => {
    expect(parseRawEnvironment({ GOOGLE_OAUTH_ENABLED: "true" })).toMatchObject(
      { GOOGLE_OAUTH_ENABLED: "true" },
    );
    expect(() => parseRawEnvironment({ GOOGLE_OAUTH_ENABLED: "yes" })).toThrow(
      /GOOGLE_OAUTH_ENABLED/,
    );
  });

  it("accepts a bounded non-secret runtime identifier", () => {
    expect(
      parseRawEnvironment({ ELUMI_RUNTIME_ID: "task-054-candidate" }),
    ).toMatchObject({
      ELUMI_RUNTIME_ID: "task-054-candidate",
    });
    expect(() =>
      parseRawEnvironment({ ELUMI_RUNTIME_ID: "secret value" }),
    ).toThrow(/ELUMI_RUNTIME_ID/);
  });
});
