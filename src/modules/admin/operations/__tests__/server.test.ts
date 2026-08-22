import { beforeEach, describe, expect, it, vi } from "vitest";

import { AppError } from "@/lib/errors";

const requireAdmin = vi.fn();
const rpc = vi.fn();
const from = vi.fn();
const recordAudit = vi.fn().mockResolvedValue(true);

vi.mock("server-only", () => ({}));
vi.mock("@/modules/authorization/server/require-current-platform-role", () => ({
  requireCurrentPlatformRole: requireAdmin,
}));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: vi.fn(async () => ({ rpc, from })),
}));
vi.mock("@/modules/admin/audit/server", () => ({
  recordAdminAuditEvent: recordAudit,
}));

describe("admin operation server boundary", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    recordAudit.mockResolvedValue(true);
  });

  it("validates IDs before authorization or database access", async () => {
    const { publishAdminImportRecord, reviewAdminClaim } =
      await import("../server");
    await expect(publishAdminImportRecord("bad")).resolves.toEqual({
      status: "invalid",
    });
    await expect(reviewAdminClaim("bad", "approve")).resolves.toEqual({
      status: "invalid",
    });
    expect(requireAdmin).not.toHaveBeenCalled();
  });

  it("requires admin and maps typed RPC arguments", async () => {
    rpc
      .mockResolvedValueOnce({ data: "operation-1", error: null })
      .mockResolvedValueOnce({ data: "published-provider", error: null })
      .mockResolvedValueOnce({ data: "operation-2", error: null });
    const { publishAdminImportRecord, reviewAdminClaim } =
      await import("../server");
    await expect(
      publishAdminImportRecord("123e4567-e89b-12d3-a456-426614174000"),
    ).resolves.toEqual({
      status: "success",
      providerSlug: "published-provider",
    });
    await expect(
      reviewAdminClaim("123e4567-e89b-12d3-a456-426614174000", " APPROVE "),
    ).resolves.toEqual({ status: "success" });
    expect(requireAdmin).toHaveBeenCalledWith("admin");
    expect(rpc).toHaveBeenNthCalledWith(1, "publish_provider_import_record", {
      p_record_id: "123e4567-e89b-12d3-a456-426614174000",
    });
    expect(rpc).toHaveBeenNthCalledWith(2, "get_published_provider_slug", {
      p_record_id: "operation-1",
    });
    expect(rpc).toHaveBeenNthCalledWith(3, "review_provider_claim_request", {
      p_claim_id: "123e4567-e89b-12d3-a456-426614174000",
      p_decision: "approve",
    });
  });

  it("does not hide an invalid operation when its required audit write fails", async () => {
    recordAudit.mockResolvedValue(false);
    const { publishAdminImportRecord } = await import("../server");
    await expect(publishAdminImportRecord("bad")).resolves.toEqual({
      status: "error",
    });
  });

  it("fails closed on RPC errors", async () => {
    rpc.mockResolvedValue({ data: null, error: new Error("private") });
    const { publishAdminImportRecord } = await import("../server");
    await expect(
      publishAdminImportRecord("123e4567-e89b-12d3-a456-426614174000"),
    ).resolves.toEqual({ status: "error" });
  });

  it.each([
    ["unauthenticated", "unauthenticated"],
    ["forbidden", "forbidden"],
  ] as const)("preserves %s authorization outcomes", async (code, status) => {
    requireAdmin.mockRejectedValue(new AppError(code, "safe message"));
    const { publishAdminImportRecord } = await import("../server");
    await expect(
      publishAdminImportRecord("123e4567-e89b-12d3-a456-426614174000"),
    ).resolves.toEqual({ status });
  });
});
