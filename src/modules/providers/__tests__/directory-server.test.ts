import { beforeEach, describe, expect, it, vi } from "vitest";

const rpc = vi.fn();

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: vi.fn(async () => ({ rpc })),
}));

describe("public provider directory read", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("passes bounded search filters and pagination to the database ranking function", async () => {
    rpc.mockResolvedValue({
      data: [
        {
          id: "provider-1",
          slug: "north-star",
          name: "North Star",
          status: "active",
          relevance_score: 10004,
          has_next_page: true,
        },
      ],
      error: null,
    });
    const { getPublicProviders } = await import("../server");

    await expect(
      getPublicProviders(" North ", "2", "Care", "Toronto"),
    ).resolves.toEqual(
      expect.objectContaining({ page: 2, error: false, hasNextPage: false }),
    );
    expect(rpc).toHaveBeenCalledWith("search_public_providers", {
      p_query: "North",
      p_category: "Care",
      p_locality: "Toronto",
      p_page: 2,
      p_page_size: 12,
    });
  });

  it("fails closed on database errors", async () => {
    rpc.mockResolvedValue({ data: null, error: new Error("private") });
    const { getPublicProviders } = await import("../server");
    await expect(getPublicProviders()).resolves.toEqual({
      providers: [],
      page: 1,
      hasNextPage: false,
      error: true,
    });
  });

  it("uses the safe page and bounded range for oversized pages", async () => {
    rpc.mockResolvedValue({ data: [], error: null });
    const { getPublicProviders } = await import("../server");

    await expect(
      getPublicProviders(undefined, "9007199254740000"),
    ).resolves.toEqual(expect.objectContaining({ page: 1, error: false }));
    expect(rpc).toHaveBeenCalledWith(
      "search_public_providers",
      expect.objectContaining({ p_page: 1 }),
    );
  });
});
