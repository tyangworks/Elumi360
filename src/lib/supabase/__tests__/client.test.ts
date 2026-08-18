import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const createBrowserClientMock = vi.fn(() => ({ kind: "browser-client" }));

vi.mock("@supabase/ssr", () => ({
  createBrowserClient: createBrowserClientMock,
}));

describe("createSupabaseBrowserClient", () => {
  afterEach(() => vi.unstubAllEnvs());

  beforeEach(() => {
    createBrowserClientMock.mockClear();
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:54321");
    vi.stubEnv(
      "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
      "local-public-key-value",
    );
  });

  it("passes the public URL and key to createBrowserClient", async () => {
    const { createSupabaseBrowserClient } = await import("../client");

    expect(createSupabaseBrowserClient()).toEqual({ kind: "browser-client" });
    expect(createBrowserClientMock).toHaveBeenCalledWith(
      "http://127.0.0.1:54321",
      "local-public-key-value",
    );
  });

  it("fails clearly when public configuration is missing", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    const { createSupabaseBrowserClient } = await import("../client");

    expect(() => createSupabaseBrowserClient()).toThrow(
      /NEXT_PUBLIC_SUPABASE_URL/,
    );
    expect(createBrowserClientMock).not.toHaveBeenCalled();
  });
});
