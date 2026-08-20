import { beforeEach, describe, expect, it, vi } from "vitest";

const range = vi.fn();
const or = vi.fn(() => ({ range }));
const orderSlug = vi.fn(() => ({ range, or }));
const orderName = vi.fn(() => ({ order: orderSlug }));
const eq = vi.fn(() => ({ order: orderName }));
const select = vi.fn(() => ({ eq }));
const from = vi.fn(() => ({ select }));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: vi.fn(async () => ({ from })),
}));

describe("public provider directory read", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("uses active-only deterministic ordering and bounded pages", async () => {
    range.mockResolvedValue({
      data: [
        {
          id: "provider-1",
          slug: "north-star",
          name: "North Star",
          status: "active",
        },
      ],
      error: null,
    });
    const { getPublicProviders } = await import("../server");

    await expect(getPublicProviders(" North ", "2")).resolves.toEqual(
      expect.objectContaining({ page: 2, error: false }),
    );
    expect(from).toHaveBeenCalledWith("providers");
    expect(eq).toHaveBeenCalledWith("status", "active");
    expect(orderName).toHaveBeenCalledWith("name", { ascending: true });
    expect(orderSlug).toHaveBeenCalledWith("slug", { ascending: true });
    expect(or).toHaveBeenCalledWith(
      'name.ilike."%North%",slug.ilike."%North%"',
    );
    expect(range).toHaveBeenCalledWith(12, 24);
  });

  it("fails closed on database errors", async () => {
    range.mockResolvedValue({ data: null, error: new Error("private") });
    const { getPublicProviders } = await import("../server");
    await expect(getPublicProviders()).resolves.toEqual({
      providers: [],
      page: 1,
      hasNextPage: false,
      error: true,
    });
  });

  it("uses the safe page and bounded range for oversized pages", async () => {
    range.mockResolvedValue({ data: [], error: null });
    const { getPublicProviders } = await import("../server");

    await expect(
      getPublicProviders(undefined, "9007199254740000"),
    ).resolves.toEqual(expect.objectContaining({ page: 1, error: false }));
    expect(range).toHaveBeenCalledWith(0, 12);
  });

  it("quotes PostgREST logic-tree values for punctuation and wildcards", async () => {
    range.mockResolvedValue({ data: [], error: null });
    const { getPublicProviders } = await import("../server");

    await getPublicProviders(String.raw`A,B()\\%_"`);

    const calls = or.mock.calls as unknown[][];
    const filter = String(calls.at(-1)?.[0] ?? "");
    expect(filter).toContain('name.ilike."%A,B()');
    expect(filter).toContain(',slug.ilike."%A,B()');
    expect(filter.match(/\\/gu)?.length).toBeGreaterThan(0);
    expect(filter).toMatch(/name\.ilike\.".*",slug\.ilike\.".*"$/u);
  });
});
