import { beforeEach, describe, expect, it, vi } from "vitest";

const getClaimsMock = vi.fn();
const createClientMock = vi.fn();

vi.mock("server-only", () => ({}));
vi.mock("@/modules/auth/server", () => ({
  getVerifiedAuthClaims: getClaimsMock,
}));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: createClientMock,
}));

describe("current profile reader", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("uses the verified subject as the explicit query filter", async () => {
    const maybeSingle = vi.fn().mockResolvedValue({
      data: {
        id: "user-1",
        display_name: "Elumi",
        created_at: "now",
        updated_at: "now",
      },
      error: null,
    });
    const eq = vi.fn(() => ({ maybeSingle }));
    const select = vi.fn(() => ({ eq }));
    getClaimsMock.mockResolvedValue({
      sub: "user-1",
      email: "user@example.com",
    });
    createClientMock.mockResolvedValue({ from: vi.fn(() => ({ select })) });

    const { getCurrentProfile } = await import("../server");
    await expect(getCurrentProfile()).resolves.toMatchObject({
      profile: { id: "user-1", display_name: "Elumi" },
    });
    expect(eq).toHaveBeenCalledWith("id", "user-1");
  });

  it("returns a stable empty result for anonymous or failed reads", async () => {
    getClaimsMock.mockResolvedValue(null);
    const { getCurrentProfile } = await import("../server");
    await expect(getCurrentProfile()).resolves.toEqual({
      claims: null,
      profile: null,
    });
  });
});
