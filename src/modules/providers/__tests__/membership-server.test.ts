import { beforeEach, describe, expect, it, vi } from "vitest";

const maybeSingle = vi.fn();
const eqProfile = vi.fn(() => ({ maybeSingle }));
const eqProvider = vi.fn(() => ({ eq: eqProfile }));
const select = vi.fn(() => ({ eq: eqProvider }));
const from = vi.fn(() => ({ select }));
const createClient = vi.fn(async () => ({ from }));
const getClaims = vi.fn();

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: createClient,
}));
vi.mock("@/modules/auth/server", () => ({
  getVerifiedAuthClaims: getClaims,
}));

describe("current Provider membership authorization", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("queries the verified profile and accepts active role membership", async () => {
    getClaims.mockResolvedValue({ sub: "user-1" });
    maybeSingle.mockResolvedValue({
      data: {
        provider_id: "123e4567-e89b-12d3-a456-426614174000",
        profile_id: "user-1",
        role: "owner",
        status: "active",
      },
      error: null,
    });
    const { hasCurrentProviderMembership } =
      await import("../server/membership");

    await expect(
      hasCurrentProviderMembership(
        "123e4567-e89b-12d3-a456-426614174000",
        "owner",
      ),
    ).resolves.toBe(true);
    expect(eqProvider).toHaveBeenCalledWith(
      "provider_id",
      "123e4567-e89b-12d3-a456-426614174000",
    );
    expect(eqProfile).toHaveBeenCalledWith("profile_id", "user-1");
  });

  it("does not authorize inactive or invalid memberships", async () => {
    getClaims.mockResolvedValue({ sub: "user-1" });
    maybeSingle.mockResolvedValue({
      data: { role: "owner", status: "inactive" },
      error: null,
    });
    const { hasCurrentProviderMembership } =
      await import("../server/membership");

    await expect(
      hasCurrentProviderMembership(
        "123e4567-e89b-12d3-a456-426614174000",
        "owner",
      ),
    ).resolves.toBe(false);
    await expect(
      hasCurrentProviderMembership(
        "123e4567-e89b-12d3-a456-426614174000",
        "admin",
      ),
    ).resolves.toBe(false);
  });

  it("distinguishes unauthenticated and lookup failures", async () => {
    const { requireCurrentProviderMembership } =
      await import("../server/membership");
    getClaims.mockResolvedValue(null);
    await expect(
      requireCurrentProviderMembership("123e4567-e89b-12d3-a456-426614174000"),
    ).rejects.toMatchObject({ code: "unauthenticated" });

    getClaims.mockResolvedValue({ sub: "user-1" });
    maybeSingle.mockResolvedValue({ data: null, error: new Error("failure") });
    await expect(
      requireCurrentProviderMembership("123e4567-e89b-12d3-a456-426614174000"),
    ).rejects.toMatchObject({ code: "authorization_lookup_failed" });
  });
});
