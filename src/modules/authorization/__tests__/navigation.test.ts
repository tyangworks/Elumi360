import { describe, expect, it, vi } from "vitest";

const hasCurrentPlatformRoleMock = vi.fn();
vi.mock("../server/has-current-platform-role", () => ({
  hasCurrentPlatformRole: hasCurrentPlatformRoleMock,
}));

describe("admin navigation authorization", () => {
  it("fails closed when the optional role lookup fails", async () => {
    hasCurrentPlatformRoleMock.mockRejectedValue(new Error("rpc unavailable"));
    const { getCurrentAdminForNavigation } =
      await import("../server/get-current-admin-for-navigation");
    await expect(getCurrentAdminForNavigation()).resolves.toBe(false);
  });
});
