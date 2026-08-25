import { beforeEach, describe, expect, it, vi } from "vitest";

const from = vi.fn();
const getClaims = vi.fn();

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: vi.fn(async () => ({ from })),
}));
vi.mock("@/modules/auth/server", () => ({
  getVerifiedAuthClaims: async () => {
    const result = await getClaims();
    return result;
  },
}));

describe("Provider claim server boundary", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getClaims.mockResolvedValue({ sub: "profile-1" });
  });

  it("rejects malformed Provider identities before database access", async () => {
    const { submitProviderClaim } = await import("../server");
    await expect(submitProviderClaim("provider-1")).resolves.toMatchObject({
      status: "invalid",
    });
    expect(from).not.toHaveBeenCalled();
  });

  it("rejects malformed resubmission identities before database access", async () => {
    const { resubmitProviderClaim } = await import("../server");
    await expect(
      resubmitProviderClaim("claim-1", "A valid declaration for testing."),
    ).resolves.toMatchObject({ status: "invalid" });
    expect(from).not.toHaveBeenCalled();
  });

  it("fails closed when identity is missing", async () => {
    getClaims.mockResolvedValue(null);
    const { submitProviderClaim } = await import("../server");
    await expect(
      submitProviderClaim(
        "123e4567-e89b-12d3-a456-426614174000",
        "I represent this Provider and can provide supporting evidence.",
      ),
    ).resolves.toEqual({
      status: "unauthenticated",
    });
    expect(from).not.toHaveBeenCalled();
  });

  it("looks up active Providers and inserts with the verified profile", async () => {
    const providerMaybeSingle = vi.fn().mockResolvedValue({
      data: { id: "123e4567-e89b-12d3-a456-426614174000" },
      error: null,
    });
    const providerEq = vi.fn();
    providerEq.mockReturnValueOnce({ eq: providerEq });
    providerEq.mockReturnValueOnce({ maybeSingle: providerMaybeSingle });
    const providerSelect = vi.fn(() => ({ eq: providerEq }));
    const claimSingle = vi.fn().mockResolvedValue({
      data: { id: "claim-1", status: "pending" },
      error: null,
    });
    const claimSelect = vi.fn(() => ({ single: claimSingle }));
    const claimInsert = vi.fn(() => ({ select: claimSelect }));
    from
      .mockReturnValueOnce({ select: providerSelect })
      .mockReturnValueOnce({ insert: claimInsert });

    const { submitProviderClaim } = await import("../server");
    await expect(
      submitProviderClaim(
        "123e4567-e89b-12d3-a456-426614174000",
        "I represent this Provider and can provide supporting evidence.",
      ),
    ).resolves.toMatchObject({ status: "success" });
    expect(providerEq).toHaveBeenCalledWith("status", "active");
    expect(claimInsert).toHaveBeenCalledWith({
      provider_id: "123e4567-e89b-12d3-a456-426614174000",
      claimant_profile_id: "profile-1",
      status: "pending",
      relationship_declaration:
        "I represent this Provider and can provide supporting evidence.",
    });
  });

  it("maps unavailable Providers and duplicate races safely", async () => {
    const unavailableMaybeSingle = vi.fn().mockResolvedValue({
      data: null,
      error: null,
    });
    const unavailableEq = vi.fn();
    unavailableEq.mockReturnValueOnce({ eq: unavailableEq });
    unavailableEq.mockReturnValueOnce({ maybeSingle: unavailableMaybeSingle });
    from.mockReturnValueOnce({
      select: vi.fn(() => ({ eq: unavailableEq })),
    });
    const { submitProviderClaim } = await import("../server");
    await expect(
      submitProviderClaim(
        "123e4567-e89b-12d3-a456-426614174000",
        "I represent this Provider and can provide supporting evidence.",
      ),
    ).resolves.toEqual({ status: "unavailable" });

    const duplicateSingle = vi.fn().mockResolvedValue({
      data: null,
      error: { code: "23505", message: "duplicate" },
    });
    const duplicateInsert = vi.fn(() => ({
      select: vi.fn(() => ({ single: duplicateSingle })),
    }));
    const duplicateMaybeSingle = vi.fn().mockResolvedValue({
      data: { id: "123e4567-e89b-12d3-a456-426614174000" },
      error: null,
    });
    const duplicateEq = vi.fn();
    duplicateEq.mockReturnValueOnce({ eq: duplicateEq });
    duplicateEq.mockReturnValueOnce({ maybeSingle: duplicateMaybeSingle });
    from
      .mockReturnValueOnce({ select: vi.fn(() => ({ eq: duplicateEq })) })
      .mockReturnValueOnce({ insert: duplicateInsert });
    await expect(
      submitProviderClaim(
        "123e4567-e89b-12d3-a456-426614174000",
        "I represent this Provider and can provide supporting evidence.",
      ),
    ).resolves.toEqual({ status: "duplicate" });
  });

  it("returns claimant-scoped pending claims and reports database errors", async () => {
    const order = vi.fn().mockResolvedValue({
      data: [{ id: "claim-1", status: "pending" }],
      error: null,
    });
    const claimsEq = vi.fn(() => ({ order }));
    from.mockReturnValueOnce({
      select: vi.fn(() => ({ eq: claimsEq })),
    });
    const { getCurrentProviderClaims } = await import("../server");
    await expect(getCurrentProviderClaims()).resolves.toEqual({
      claims: [{ id: "claim-1", status: "pending" }],
      error: false,
    });

    const failedOrder = vi.fn().mockResolvedValue({
      data: null,
      error: new Error("private"),
    });
    const failedEq = vi.fn(() => ({ order: failedOrder }));
    from.mockReturnValueOnce({ select: vi.fn(() => ({ eq: failedEq })) });
    await expect(getCurrentProviderClaims()).resolves.toEqual({
      claims: [],
      error: true,
    });
  });
});
