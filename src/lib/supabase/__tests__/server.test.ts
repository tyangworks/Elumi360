import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const cookieStore = {
  getAll: vi.fn(() => [{ name: "sb-token", value: "public-token" }]),
  set: vi.fn(),
};
const cookiesMock = vi.fn(async () => cookieStore);
const createServerClientMock = vi.fn((_url, _key, options) => ({ options }));

vi.mock("next/headers", () => ({ cookies: cookiesMock }));
vi.mock("server-only", () => ({}));
vi.mock("@supabase/ssr", () => ({
  createServerClient: createServerClientMock,
}));

describe("createSupabaseServerClient", () => {
  afterEach(() => vi.unstubAllEnvs());

  beforeEach(() => {
    cookiesMock.mockClear();
    createServerClientMock.mockClear();
    cookieStore.getAll.mockClear();
    cookieStore.set.mockClear();
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:54321");
    vi.stubEnv(
      "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
      "local-public-key-value",
    );
  });

  it("awaits cookies and uses the current getAll/setAll adapter", async () => {
    const { createSupabaseServerClient } = await import("../server");

    await createSupabaseServerClient();
    const options = createServerClientMock.mock.calls[0]?.[2] as {
      cookies: { getAll: () => unknown; setAll: (items: unknown[]) => void };
    };

    expect(cookiesMock).toHaveBeenCalledOnce();
    expect(createServerClientMock).toHaveBeenCalledWith(
      "http://127.0.0.1:54321",
      "local-public-key-value",
      expect.any(Object),
    );
    expect(options.cookies.getAll()).toEqual([
      { name: "sb-token", value: "public-token" },
    ]);
    options.cookies.setAll([
      { name: "sb-token", value: "updated", options: { path: "/" } },
    ]);
    expect(cookieStore.set).toHaveBeenCalledWith("sb-token", "updated", {
      path: "/",
    });
  });

  it("handles cookie write failures in a Server Component context", async () => {
    cookieStore.set.mockImplementation(() => {
      throw new Error("headers already sent");
    });
    const { createSupabaseServerClient } = await import("../server");
    await createSupabaseServerClient();
    const options = createServerClientMock.mock.calls[0]?.[2] as {
      cookies: { setAll: (items: unknown[]) => void };
    };

    expect(() =>
      options.cookies.setAll([
        { name: "sb-token", value: "updated", options: {} },
      ]),
    ).not.toThrow();
  });
});
