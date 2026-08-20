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

describe("current platform-role authorization", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("reads only the verified current profile and maps assigned roles", async () => {
    const eq = vi
      .fn()
      .mockResolvedValue({ data: [{ role: "admin" }], error: null });
    const select = vi.fn(() => ({ eq }));
    getClaimsMock.mockResolvedValue({ sub: "user-1" });
    createClientMock.mockResolvedValue({ from: vi.fn(() => ({ select })) });

    const { getCurrentPlatformRoles } =
      await import("../server/get-current-platform-roles");
    await expect(getCurrentPlatformRoles()).resolves.toEqual(["admin"]);
    expect(eq).toHaveBeenCalledWith("profile_id", "user-1");
  });

  it("returns no roles for an unauthenticated request", async () => {
    getClaimsMock.mockResolvedValue(null);
    const { getCurrentPlatformRoles } =
      await import("../server/get-current-platform-roles");
    await expect(getCurrentPlatformRoles()).resolves.toEqual([]);
  });

  it("does not turn a role-table error into authorization", async () => {
    const eq = vi
      .fn()
      .mockResolvedValue({ data: null, error: new Error("database failure") });
    const select = vi.fn(() => ({ eq }));
    getClaimsMock.mockResolvedValue({ sub: "user-1" });
    createClientMock.mockResolvedValue({ from: vi.fn(() => ({ select })) });

    const { getCurrentPlatformRoles } =
      await import("../server/get-current-platform-roles");
    await expect(getCurrentPlatformRoles()).rejects.toMatchObject({
      code: "authorization_lookup_failed",
    });
  });

  it("uses the database predicate and fails closed on lookup errors", async () => {
    const rpc = vi.fn().mockResolvedValue({ data: true, error: null });
    getClaimsMock.mockResolvedValue({ sub: "user-1" });
    createClientMock.mockResolvedValue({ rpc });
    const { hasCurrentPlatformRole } =
      await import("../server/has-current-platform-role");
    await expect(hasCurrentPlatformRole("admin")).resolves.toBe(true);
    expect(rpc).toHaveBeenCalledWith("has_platform_role", { p_role: "admin" });

    rpc.mockResolvedValue({ data: null, error: new Error("database failure") });
    await expect(hasCurrentPlatformRole("admin")).rejects.toMatchObject({
      code: "authorization_lookup_failed",
    });
  });

  it("distinguishes authentication failure from forbidden access", async () => {
    const { requireCurrentPlatformRole } =
      await import("../server/require-current-platform-role");
    getClaimsMock.mockResolvedValue(null);
    await expect(requireCurrentPlatformRole("admin")).rejects.toMatchObject({
      code: "unauthenticated",
    });

    getClaimsMock.mockResolvedValue({ sub: "user-1" });
    createClientMock.mockResolvedValue({
      rpc: vi.fn().mockResolvedValue({ data: false, error: null }),
    });
    await expect(requireCurrentPlatformRole("admin")).rejects.toMatchObject({
      code: "forbidden",
    });
  });
});
