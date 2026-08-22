import { beforeEach, describe, expect, it, vi } from "vitest";

const rpc = vi.fn();
const createClient = vi.fn(async () => ({ rpc }));
const requireRole = vi.fn();

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: createClient,
}));
vi.mock("@/modules/authorization/server/require-current-platform-role", () => ({
  requireCurrentPlatformRole: requireRole,
}));

describe("Provider import server boundary", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("requires admin authorization and maps normalized input to RPC", async () => {
    rpc.mockResolvedValue({
      data: {
        record_id: "record-1",
        outcome: "inserted",
        status: "pending",
        validation_errors: [],
      },
      error: null,
    });
    const { ingestProviderImportRecord } = await import("../server");
    await expect(
      ingestProviderImportRecord({
        sourceKey: "crawler",
        sourceRunId: "run-1",
        record: { sourceRecordId: "source-1", name: "North Star Centre" },
      }),
    ).resolves.toMatchObject({ recordId: "record-1", outcome: "inserted" });
    expect(requireRole).toHaveBeenCalledWith("admin");
    expect(rpc).toHaveBeenCalledWith(
      "ingest_provider_import_record_result",
      expect.objectContaining({
        p_source_key: "crawler",
        p_normalized_slug: "north-star-centre",
      }),
    );
  });

  it("does not expose RPC failures", async () => {
    rpc.mockResolvedValue({ data: null, error: new Error("private failure") });
    const { ingestProviderImportRecord } = await import("../server");
    await expect(
      ingestProviderImportRecord({
        sourceKey: "crawler",
        sourceRunId: "run-1",
        record: { sourceRecordId: "source-1", name: "North Star Centre" },
      }),
    ).rejects.toMatchObject({ code: "provider_import_failed" });
  });
});
