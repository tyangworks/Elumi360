import { afterEach, describe, expect, it, vi } from "vitest";

import { getSupabasePublicConfig } from "../public";

describe("Supabase public configuration", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("accepts local and hosted public URLs and key formats", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:54321");
    vi.stubEnv(
      "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
      "local-anon-style-public-key",
    );
    expect(getSupabasePublicConfig()).toEqual({
      url: "http://127.0.0.1:54321",
      publishableKey: "local-anon-style-public-key",
    });

    vi.stubEnv(
      "NEXT_PUBLIC_SUPABASE_URL",
      "https://example-project.supabase.co",
    );
    vi.stubEnv(
      "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
      "sb_publishable_example_public_key",
    );
    expect(getSupabasePublicConfig().url).toBe(
      "https://example-project.supabase.co",
    );
  });

  it.each([
    ["NEXT_PUBLIC_SUPABASE_URL", ""],
    ["NEXT_PUBLIC_SUPABASE_URL", "ftp://example.com"],
    ["NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", ""],
    ["NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "   "],
  ])("rejects invalid %s", (variable, value) => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:54321");
    vi.stubEnv(
      "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
      "local-anon-style-public-key",
    );
    vi.stubEnv(variable, value);

    expect(() => getSupabasePublicConfig()).toThrow(new RegExp(variable));
  });

  it("does not require or expose a secret variable", () => {
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "secret-value-not-used");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:54321");
    vi.stubEnv(
      "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
      "local-anon-style-public-key",
    );

    const config = getSupabasePublicConfig();
    expect(config).not.toHaveProperty("SUPABASE_SERVICE_ROLE_KEY");
  });

  it("does not echo a supplied key in validation errors", () => {
    const suppliedKey = "short-secret";
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:54321");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", suppliedKey);

    try {
      getSupabasePublicConfig();
      throw new Error("expected configuration to fail");
    } catch (error) {
      expect(String(error)).not.toContain(suppliedKey);
    }
  });
});
