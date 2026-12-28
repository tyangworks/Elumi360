import { beforeEach, describe, expect, it, vi } from "vitest";

const getClaimsMock = vi.fn();
const createClientMock = vi.fn();
const revalidatePathMock = vi.fn();

vi.mock("server-only", () => ({}));
vi.mock("@/modules/auth/server", () => ({
  getVerifiedAuthClaims: getClaimsMock,
}));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: createClientMock,
}));
vi.mock("next/cache", () => ({ revalidatePath: revalidatePathMock }));

describe("profile update action", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("validates before creating a database client", async () => {
    const { updateCurrentProfile } = await import("../actions");
    const result = await updateCurrentProfile({ displayName: "a".repeat(81) });
    expect(result.status).toBe("error");
    expect(createClientMock).not.toHaveBeenCalled();
  });

  it("updates only the verified user's normalized display name", async () => {
    const maybeSingle = vi
      .fn()
      .mockResolvedValue({ data: { id: "user-1" }, error: null });
    const select = vi.fn(() => ({ maybeSingle }));
    const eq = vi.fn(() => ({ select }));
    const update = vi.fn(() => ({ eq }));
    getClaimsMock.mockResolvedValue({ sub: "user-1" });
    createClientMock.mockResolvedValue({ from: vi.fn(() => ({ update })) });

    const { updateCurrentProfile } = await import("../actions");
    await expect(
      updateCurrentProfile({
        displayName: "  Elumi  ",
        address: { city: " Ottawa ", address_line2: " " },
      }),
    ).resolves.toEqual({
      status: "success",
      message: "Profile saved.",
    });
    expect(update).toHaveBeenCalledWith({
      display_name: "Elumi",
      city: "Ottawa",
      address_line2: null,
      contact_phone: "",
      preferred_language: "en",
      timezone: "UTC",
    });
    expect(eq).toHaveBeenCalledWith("id", "user-1");
    expect(revalidatePathMock).toHaveBeenCalledWith("/account/profile");
  });

  it("does not report a save when no owner row was updated", async () => {
    getClaimsMock.mockResolvedValue({ sub: "user-1" });
    createClientMock.mockResolvedValue({
      from: () => ({
        update: () => ({
          eq: () => ({
            select: () => ({
              maybeSingle: async () => ({ data: null, error: null }),
            }),
          }),
        }),
      }),
    });
    const { updateCurrentProfile } = await import("../actions");
    expect((await updateCurrentProfile({ displayName: "Name" })).status).toBe(
      "error",
    );
  });
  it("does not expose provider failures", async () => {
    const maybeSingle = vi.fn().mockResolvedValue({
      data: null,
      error: { message: "private db detail" },
    });
    const select = vi.fn(() => ({ maybeSingle }));
    const eq = vi.fn(() => ({ select }));
    const update = vi.fn(() => ({ eq }));
    getClaimsMock.mockResolvedValue({ sub: "user-1" });
    createClientMock.mockResolvedValue({ from: vi.fn(() => ({ update })) });

    const { updateCurrentProfile } = await import("../actions");
    const result = await updateCurrentProfile({ displayName: "Name" });
    expect(result).toEqual({
      status: "error",
      message: "We could not save your profile. Try again.",
    });
  });
});
