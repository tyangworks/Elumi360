import { beforeEach, describe, expect, it, vi } from "vitest";

const maybeSingle = vi.fn();
const eqStatus = vi.fn(() => ({ maybeSingle }));
const eqSlug = vi.fn(() => ({ eq: eqStatus }));
const select = vi.fn(() => ({ eq: eqSlug }));
const from = vi.fn(() => ({ select }));
const createClient = vi.fn(async () => ({ from }));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: createClient,
}));

describe("public provider read", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("normalizes the slug and requests only active providers", async () => {
    maybeSingle.mockResolvedValue({
      data: { id: "provider-1", slug: "north-star", status: "active" },
      error: null,
    });
    const { getPublicProviderBySlug } = await import("../server");

    await expect(getPublicProviderBySlug(" North-Star ")).resolves.toEqual({
      status: "found",
      provider: expect.objectContaining({
        slug: "north-star",
        status: "active",
      }),
    });
    expect(from).toHaveBeenCalledWith("providers");
    expect(eqSlug).toHaveBeenCalledWith("slug", "north-star");
    expect(eqStatus).toHaveBeenCalledWith("status", "active");
  });

  it("fails closed for invalid input and database errors", async () => {
    const { getPublicProviderBySlug } = await import("../server");
    await expect(getPublicProviderBySlug("../private")).resolves.toEqual({
      status: "not_found",
    });
    maybeSingle.mockResolvedValue({ data: null, error: new Error("private") });
    await expect(getPublicProviderBySlug("north-star")).resolves.toEqual({
      status: "error",
    });
  });
});
