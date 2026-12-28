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

  it.each([
    [
      false,
      "/account/provider-claims?provider=abc",
      "/provider/sign-in?next=%2Fprovider%2Fclaims%3Fprovider%3Dabc",
    ],
    [true, "/provider/sign-in?next=%2Fprovider%2Fcreate", "/provider/create"],
    [true, "/provider/sign-up?next=%2Faccount", "/provider"],
    [true, "/sign-in?next=%2F%2Fevil.example", "/account"],
    [true, "/sign-in?next=%2Fproviders", "/providers"],
    [true, "/provider/sign-in?next=%2Fprovider%2Fsign-in", "/provider"],
  ] as const)("routes signed-in=%s at %s", async (signedIn, path, expected) => {
    getClaimsMock.mockResolvedValue({
      data: { claims: signedIn ? { sub: "test" } : null },
    });
    const { NextRequest } = await import("next/server");
    const { updateSupabaseAuthSession } = await import("../proxy");
    const origin = "https://workspace.example";
    const response = await updateSupabaseAuthSession(
      new NextRequest(origin + path),
    );
    expect(response.headers.get("location")).toBe(origin + expected);
  });
});
