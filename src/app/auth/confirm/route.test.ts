import { beforeEach, describe, expect, it, vi } from "vitest";

const verifyOtpMock = vi.fn();
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: vi.fn(async () => ({
    auth: { verifyOtp: verifyOtpMock },
  })),
}));

describe("confirmation route", () => {
  beforeEach(() => verifyOtpMock.mockReset());

  it("rejects missing and unsupported confirmation input", async () => {
    const { NextRequest } = await import("next/server");
    const { GET } = await import("./route");
    const response = await GET(
      new NextRequest(
        "http://127.0.0.1:3100/auth/confirm?type=recovery&token_hash=secret",
      ),
    );
    expect(response.headers.get("location")).toContain("confirmation_failed");
    expect(verifyOtpMock).not.toHaveBeenCalled();
  });

  it("rejects email-change confirmation outside TASK-004 scope", async () => {
    const { NextRequest } = await import("next/server");
    const { GET } = await import("./route");
    const response = await GET(
      new NextRequest(
        "http://127.0.0.1:3100/auth/confirm?type=email_change&token_hash=secret",
      ),
    );
    expect(response.headers.get("location")).toContain("confirmation_failed");
    expect(verifyOtpMock).not.toHaveBeenCalled();
  });

  it("verifies supported token hashes and redirects without the token", async () => {
    verifyOtpMock.mockResolvedValue({ error: null });
    const { NextRequest } = await import("next/server");
    const { GET } = await import("./route");
    const response = await GET(
      new NextRequest(
        "http://127.0.0.1:3100/auth/confirm?type=email&token_hash=secret&next=/account",
      ),
    );
    expect(verifyOtpMock).toHaveBeenCalledWith({
      token_hash: "secret",
      type: "email",
    });
    expect(response.headers.get("location")).toMatch(/\/account$/);
  });
});
