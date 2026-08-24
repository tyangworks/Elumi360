import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const recordAudit = vi.fn(async () => true);
vi.mock("@/modules/admin/audit/server", () => ({
  recordAdminAuditEvent: recordAudit,
}));

const requireRole = vi.fn();
const ingest = vi.fn();
const getAdminOperations = vi.fn(async () => ({
  imports: [],
  claims: [],
  error: false,
}));

vi.mock("@/modules/authorization/server/require-current-platform-role", () => ({
  requireCurrentPlatformRole: requireRole,
}));
vi.mock("@/modules/providers/import/server", () => ({
  ingestProviderImportRecord: ingest,
}));
vi.mock("@/modules/admin/operations/server", () => ({
  getAdminOperations,
}));

describe("admin Provider CSV partial commit", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    recordAudit.mockResolvedValue(true);
    ingest
      .mockResolvedValueOnce({
        outcome: "inserted",
        status: "pending",
        validationErrors: [],
        normalized: { normalizedSlug: "valid-provider" },
      })
      .mockResolvedValueOnce({
        outcome: "existing",
        status: "pending",
        validationErrors: [],
        normalized: { normalizedSlug: "valid-provider" },
      });
  });

  it("commits valid rows while classifying duplicate and invalid rows", async () => {
    const { commitProviderCsv } = await import("../actions");
    const result = await commitProviderCsv(
      "source_record_id,name,slug\nvalid-1,Valid Provider,valid-provider\nvalid-1,Valid Provider,valid-provider\ninvalid-1,,",
      {},
      "crawler",
      "",
    );
    expect(result).toMatchObject({
      committed: 1,
      duplicate: 1,
      skipped: 1,
      failed: 0,
    });
    expect(result.outcomes.slice(0, 2)).toEqual([
      { rowNumber: 2, status: "pending", errors: [] },
      { rowNumber: 3, status: "pending", errors: [] },
    ]);
    expect(result.outcomes[2]).toMatchObject({
      rowNumber: 4,
      status: "invalid",
      errors: expect.arrayContaining(["invalid_name", "invalid_slug"]),
    });
    expect(ingest).toHaveBeenCalledTimes(2);
  });

  it("does not ingest any rows from an oversized file", async () => {
    const { IMPORT_MAX_ROWS } = await import("../csv");
    const { commitProviderCsv } = await import("../actions");
    const csv = [
      "source_record_id,name,slug",
      ...Array.from(
        { length: IMPORT_MAX_ROWS + 1 },
        (_, index) => `row-${index},Provider ${index},provider-${index}`,
      ),
    ].join("\n");
    const result = await commitProviderCsv(csv, {}, "crawler", "");
    expect(result).toMatchObject({
      committed: 0,
      duplicate: 0,
      skipped: 0,
      failed: 0,
    });
    expect(result.preview.fatalErrors).toEqual(["too_many_rows"]);
    expect(ingest).not.toHaveBeenCalled();
  });

  it("reports required audit persistence failure instead of claiming a complete import", async () => {
    recordAudit.mockResolvedValue(false);
    const { commitProviderCsv } = await import("../actions");
    const result = await commitProviderCsv(
      "source_record_id,name,slug\nvalid-1,Valid Provider,valid-provider",
      {},
      "crawler",
      "",
    );
    expect(result).toMatchObject({ committed: 1, auditError: true, failed: 1 });
  });

  it("rejects an invalid optional source URL before ingesting rows", async () => {
    const { commitProviderCsv } = await import("../actions");
    const result = await commitProviderCsv(
      "name,slug\nValid Provider,valid-provider",
      {},
      "csv",
      "not-a-url",
    );
    expect(result).toMatchObject({ committed: 0, skipped: 1, failed: 0 });
    expect(result.outcomes[0]?.errors).toContain("invalid_source_url");
    expect(ingest).not.toHaveBeenCalled();
  });
});
