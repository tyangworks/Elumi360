import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/modules/admin/audit/server", () => ({
  recordAdminAuditEvent: vi.fn(async () => true),
}));

const publishAdminImportRecord = vi.fn();
const reviewAdminClaim = vi.fn();

vi.mock("../server", () => ({
  publishAdminImportRecord,
  reviewAdminClaim,
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

describe("admin operation actions", () => {
  beforeEach(() => vi.clearAllMocks());

  it("maps successful publication and review outcomes", async () => {
    publishAdminImportRecord.mockResolvedValue({
      status: "success",
      providerSlug: "published-provider",
    });
    reviewAdminClaim.mockResolvedValue({ status: "success" });
    const { publishProviderImportRecord, reviewProviderClaimRequest } =
      await import("../actions");
    await expect(
      publishProviderImportRecord("123e4567-e89b-12d3-a456-426614174000"),
    ).resolves.toEqual({
      status: "success",
      message: "Admin operation completed.",
    });
    await expect(
      reviewProviderClaimRequest(
        "123e4567-e89b-12d3-a456-426614174000",
        "approve",
      ),
    ).resolves.toEqual({
      status: "success",
      message: "Admin operation completed.",
    });
  });

  it("revalidates the published Provider detail path", async () => {
    publishAdminImportRecord.mockResolvedValue({
      status: "success",
      providerSlug: "published-provider",
    });
    const { revalidatePath } = await import("next/cache");
    const { publishProviderImportRecord } = await import("../actions");
    await publishProviderImportRecord("123e4567-e89b-12d3-a456-426614174000");
    expect(revalidatePath).toHaveBeenCalledWith(
      "/providers/published-provider",
    );
  });

  it("rejects invalid input before calling the server boundary", async () => {
    const { publishProviderImportRecord, reviewProviderClaimRequest } =
      await import("../actions");
    await expect(publishProviderImportRecord("bad")).resolves.toMatchObject({
      status: "invalid",
    });
    await expect(
      reviewProviderClaimRequest("bad", "approve"),
    ).resolves.toMatchObject({ status: "invalid" });
    expect(publishAdminImportRecord).not.toHaveBeenCalled();
    expect(reviewAdminClaim).not.toHaveBeenCalled();
  });
});
