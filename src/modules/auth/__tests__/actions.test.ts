import { beforeEach, describe, expect, it, vi } from "vitest";
const signUpMock = vi.fn();
const signInMock = vi.fn();
const signOutMock = vi.fn();
const createServerClientMock = vi.fn(async () => ({
  auth: {
    signUp: signUpMock,
    signInWithPassword: signInMock,
    signOut: signOutMock,
  },
}));

vi.mock("next/navigation", () => ({
  redirect: vi.fn(() => {
    throw new Error("redirect");
  }),
}));

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: createServerClientMock,
}));

describe("auth actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("validates sign-up before calling Supabase", async () => {
    const { signUpWithEmailPassword } = await import("../actions");
    const result = await signUpWithEmailPassword({
      email: "bad",
      password: "short",
      confirmPassword: "no",
    });
    expect(result.status).toBe("error");
    expect(signUpMock).not.toHaveBeenCalled();
  });

  it("sends only email and password and redirects on session signup", async () => {
    signUpMock.mockResolvedValue({ data: { session: {} }, error: null });
    const { signUpWithEmailPassword } = await import("../actions");
    const result = await signUpWithEmailPassword({
      email: " user@example.com ",
      password: "passphrase",
      confirmPassword: "passphrase",
    });
    expect(result).toEqual({ status: "success", redirectTo: "/account" });
    expect(signUpMock).toHaveBeenCalledWith({
      email: "user@example.com",
      password: "passphrase",
    });
  });

  it("normalizes invalid sign-in credentials", async () => {
    signInMock.mockResolvedValue({ error: new Error("raw provider detail") });
    const { signInWithEmailPassword } = await import("../actions");
    const result = await signInWithEmailPassword({
      email: "user@example.com",
      password: "passphrase",
    });
    expect(result).toEqual({
      status: "error",
      message: "Email or password is incorrect.",
    });
    expect(JSON.stringify(result)).not.toContain("raw provider detail");
  });

  it("uses local sign-out scope", async () => {
    signOutMock.mockResolvedValue({ error: null });
    const { signOutCurrentSession } = await import("../actions");
    await expect(signOutCurrentSession()).rejects.toThrow();
    expect(signOutMock).toHaveBeenCalledWith({ scope: "local" });
  });
});
