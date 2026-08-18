import { describe, expect, it, vi } from "vitest";

const getClaimsMock = vi.fn();
vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: vi.fn(async () => ({
    auth: { getClaims: getClaimsMock },
  })),
}));

describe("verified auth claims", () => {
  it("returns a subject from getClaims", async () => {
    getClaimsMock.mockResolvedValue({
      data: { claims: { sub: "user-1", email: "user@example.com" } },
      error: null,
    });
    const { getVerifiedAuthClaims } = await import("../server");
    await expect(getVerifiedAuthClaims()).resolves.toMatchObject({
      sub: "user-1",
    });
  });

  it("treats missing claims as anonymous", async () => {
    getClaimsMock.mockResolvedValue({ data: { claims: null }, error: null });
    const { getVerifiedAuthClaims } = await import("../server");
    await expect(getVerifiedAuthClaims()).resolves.toBeNull();
  });
});
