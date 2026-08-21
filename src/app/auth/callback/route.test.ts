import { beforeEach, describe, expect, it, vi } from "vitest";

const exchangeCodeForSessionMock = vi.fn();
const createServerClientMock = vi.fn(async (response?: Response) => {
  response?.headers.append("Set-Cookie", "sb-test=session; Path=/");
  return { auth: { exchangeCodeForSession: exchangeCodeForSessionMock } };
});
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: createServerClientMock,
}));

describe("auth callback route", () => {
  beforeEach(() => exchangeCodeForSessionMock.mockReset());

  it("sends recovery callbacks to the password update route", async () => {
    exchangeCodeForSessionMock.mockResolvedValue({ error: null });
    const { NextRequest } = await import("next/server");
    const { GET } = await import("./route");
    const response = await GET(
      new NextRequest(
        "http://127.0.0.1:3100/auth/callback?code=abc&flow=recovery&next=%2Faccount%2Fprofile",
      ),
    );
    expect(exchangeCodeForSessionMock).toHaveBeenCalledWith("abc");
    expect(response.headers.get("location")).toMatch(
      /\/auth\/recovery\/update$/,
    );
    expect(response.headers.get("set-cookie")).toContain("sb-test=session");
  });

  it("classifies rejected and thrown recovery exchanges as recovery failures", async () => {
    exchangeCodeForSessionMock.mockResolvedValueOnce({
      error: new Error("expired"),
    });
    const { NextRequest } = await import("next/server");
    const { GET } = await import("./route");
    const rejected = await GET(
      new NextRequest(
        "http://127.0.0.1:3100/auth/callback?code=abc&flow=recovery",
      ),
    );
    expect(rejected.headers.get("location")).toContain("recovery_failed");
    exchangeCodeForSessionMock.mockRejectedValueOnce(new Error("network"));
    const thrown = await GET(
      new NextRequest(
        "http://127.0.0.1:3100/auth/callback?code=abc&flow=recovery",
      ),
    );
    expect(thrown.headers.get("location")).toContain("recovery_failed");
  });

  it("uses a recovery-specific error for a missing recovery code", async () => {
    const { NextRequest } = await import("next/server");
    const { GET } = await import("./route");
    const response = await GET(
      new NextRequest("http://127.0.0.1:3100/auth/callback?flow=recovery"),
    );
    expect(response.headers.get("location")).toContain(
      "/auth/error?code=recovery_failed",
    );
  });

  it("rejects callbacks without a code and never follows an external next", async () => {
    const { NextRequest } = await import("next/server");
    const { GET } = await import("./route");
    const response = await GET(
      new NextRequest(
        "http://127.0.0.1:3100/auth/callback?next=https://evil.example",
      ),
    );
    expect(response.headers.get("location")).toContain(
      "/auth/error?code=oauth_failed",
    );
    expect(exchangeCodeForSessionMock).not.toHaveBeenCalled();
  });
});
