import { describe, expect, it } from "vitest";

import {
  resolveBaseUrl,
  resolveEnvironment,
  resolveEnvironmentConfig,
  resolveLogLevel,
  resolveGoogleOAuthEnabled,
} from "../resolve";

describe("environment resolution", () => {
  it.each([
    ["local", "local"],
    ["test", "test"],
    ["preview", "preview"],
    ["staging", "staging"],
    ["production", "production"],
  ] as const)("resolves explicit %s", (value, expected) => {
    expect(resolveEnvironment({ ELUMI_ENV: value })).toBe(expected);
  });

  it("gives explicit ELUMI_ENV precedence over platform inputs", () => {
    expect(
      resolveEnvironment({
        ELUMI_ENV: "staging",
        NODE_ENV: "test",
        VERCEL_ENV: "production",
      }),
    ).toBe("staging");
  });

  it.each([
    ["production", "production"],
    ["preview", "preview"],
    ["development", "local"],
  ] as const)("maps VERCEL_ENV=%s to %s", (value, expected) => {
    expect(resolveEnvironment({ VERCEL_ENV: value })).toBe(expected);
  });

  it("maps the test runtime to test", () => {
    expect(resolveEnvironment({ NODE_ENV: "test" })).toBe("test");
  });

  it("does not classify a production Next build as live production", () => {
    expect(resolveEnvironment({ NODE_ENV: "production" })).toBe("local");
  });

  it("accepts an explicit base URL", () => {
    expect(resolveBaseUrl({ APP_BASE_URL: "https://example.com" }).origin).toBe(
      "https://example.com",
    );
  });

  it("derives HTTPS URLs from Vercel production and preview hostnames", () => {
    expect(
      resolveBaseUrl({
        VERCEL_ENV: "production",
        VERCEL_PROJECT_PRODUCTION_URL: "elumi360.com",
      }).origin,
    ).toBe("https://elumi360.com");
    expect(
      resolveBaseUrl({
        VERCEL_ENV: "preview",
        VERCEL_URL: "elumi360-git-feature.vercel.app",
      }).origin,
    ).toBe("https://elumi360-git-feature.vercel.app");
  });

  it("falls back to localhost and respects PORT", () => {
    expect(resolveBaseUrl({}).origin).toBe("http://localhost:3000");
    expect(resolveBaseUrl({ PORT: "3100" }).origin).toBe(
      "http://localhost:3100",
    );
  });

  it("rejects malformed ports clearly", () => {
    expect(() => resolveBaseUrl({ PORT: "not-a-port" })).toThrow(/PORT/);
    expect(() => resolveBaseUrl({ PORT: "70000" })).toThrow(/PORT/);
  });

  it("defaults logging to info and validates explicit levels", () => {
    expect(resolveLogLevel({})).toBe("info");
    expect(resolveLogLevel({ LOG_LEVEL: "debug" })).toBe("debug");
    expect(() => resolveLogLevel({ LOG_LEVEL: "verbose" })).toThrow(
      /LOG_LEVEL/,
    );
  });

  it("keeps Google OAuth disabled unless explicitly enabled", () => {
    expect(resolveGoogleOAuthEnabled({})).toBe(false);
    expect(resolveGoogleOAuthEnabled({ GOOGLE_OAUTH_ENABLED: "true" })).toBe(
      true,
    );
  });

  it("includes Google OAuth readiness in the resolved server configuration", () => {
    expect(resolveEnvironmentConfig({}).googleOAuthEnabled).toBe(false);
    expect(
      resolveEnvironmentConfig({ GOOGLE_OAUTH_ENABLED: "true" })
        .googleOAuthEnabled,
    ).toBe(true);
  });
});
