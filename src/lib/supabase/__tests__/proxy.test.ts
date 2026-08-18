import { beforeEach, describe, expect, it, vi } from "vitest";

const getClaimsMock = vi.fn();
let clientOptions: {
  cookies: {
    getAll: () => unknown[];
    setAll: (
      items: Array<{
        name: string;
        value: string;
        options?: Record<string, unknown>;
      }>,
    ) => void;
  };
};
vi.mock("@supabase/ssr", () => ({
  createServerClient: vi.fn(
    (_url: string, _key: string, options: typeof clientOptions) => {
      clientOptions = options;
      return { auth: { getClaims: getClaimsMock } };
    },
  ),
}));

describe("Supabase Proxy session helper", () => {
  beforeEach(() => {
    vi.resetModules();
    getClaimsMock.mockReset();
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:54321");
    vi.stubEnv(
      "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
      "local-public-key-value",
    );
  });

  it("calls getClaims and preserves refreshed cookies on protected redirects", async () => {
    getClaimsMock.mockImplementation(async () => {
      expect(clientOptions.cookies.getAll()).toEqual([]);
      clientOptions.cookies.setAll([
        { name: "sb-test", value: "updated", options: { path: "/" } },
      ]);
      return { data: { claims: null }, error: null };
    });
    const { NextRequest } = await import("next/server");
    const { updateSupabaseAuthSession } = await import("../proxy");
    const request = new NextRequest("http://127.0.0.1:3100/account");
    const response = await updateSupabaseAuthSession(request);
    expect(getClaimsMock).toHaveBeenCalledOnce();
    expect(response.headers.get("location")).toContain(
      "/sign-in?next=%2Faccount",
    );
    expect(response.cookies.get("sb-test")?.value).toBe("updated");
  });
});
