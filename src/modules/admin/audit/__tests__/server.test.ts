import { beforeEach, describe, expect, it, vi } from "vitest";

const requireAdmin = vi.fn();
const rpc = vi.fn();

vi.mock("server-only", () => ({}));
vi.mock("@/modules/authorization/server/require-current-platform-role", () => ({
  requireCurrentPlatformRole: requireAdmin,
}));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: vi.fn(async () => ({ rpc })),
}));

describe("admin audit server boundary", () => {
  beforeEach(() => vi.clearAllMocks());

  it("requires admin and maps bounded filters", async () => {
    rpc.mockResolvedValue({
      data: [{ id: "event-1", action: "update" }],
      error: null,
    });
    const { getAdminAuditEvents } = await import("../server");
    await expect(getAdminAuditEvents("update", "provider")).resolves.toEqual({
      events: [{ id: "event-1", action: "update" }],
      error: false,
    });
    expect(requireAdmin).toHaveBeenCalledWith("admin");
    expect(rpc).toHaveBeenCalledWith("get_admin_audit_events", {
      p_action: "update",
      p_target_type: "provider",
      p_limit: 100,
    });
  });

  it("fails closed on read errors", async () => {
    rpc.mockResolvedValue({ data: null, error: new Error("private") });
    const { getAdminAuditEvents } = await import("../server");
    await expect(getAdminAuditEvents()).resolves.toEqual({
      events: [],
      error: true,
    });
  });
});
