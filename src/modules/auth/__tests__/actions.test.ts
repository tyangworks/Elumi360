import { beforeEach, describe, expect, it, vi } from "vitest";
const signUpMock = vi.fn();
const signInMock = vi.fn();
const signOutMock = vi.fn();
const signInWithOAuthMock = vi.fn();
const resetPasswordForEmailMock = vi.fn();
const getClaimsMock = vi.fn();
const updateUserMock = vi.fn();
const createServerClientMock = vi.fn(async () => ({
  auth: {
    signUp: signUpMock,
    signInWithPassword: signInMock,
    signOut: signOutMock,
    signInWithOAuth: signInWithOAuthMock,
    resetPasswordForEmail: resetPasswordForEmailMock,
    getClaims: getClaimsMock,
    updateUser: updateUserMock,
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

  it("validates recovery email without contacting Supabase", async () => {
    const { requestPasswordRecovery } = await import("../actions");
    const result = await requestPasswordRecovery("not-an-email");
    expect(result.status).toBe("error");
    expect(resetPasswordForEmailMock).not.toHaveBeenCalled();
  });

  it("builds a recovery callback with the recovery flow", async () => {
    resetPasswordForEmailMock.mockResolvedValue({ error: null });
    const { requestPasswordRecovery } = await import("../actions");
    await requestPasswordRecovery("user@example.com");
    const [, options] = resetPasswordForEmailMock.mock.calls[0];
    const callback = new URL(options.redirectTo);
    expect(callback.pathname).toBe("/auth/callback");
    expect(callback.searchParams.get("flow")).toBe("recovery");
    expect(callback.searchParams.get("next")).toBeNull();
  });

  it("updates a password only with verified recovery claims", async () => {
    getClaimsMock.mockResolvedValue({
      data: { claims: { sub: "user-1" } },
      error: null,
    });
    updateUserMock.mockResolvedValue({ error: null });
    const { updatePassword } = await import("../actions");
    await expect(
      updatePassword({
        password: "new-passphrase",
        confirmPassword: "new-passphrase",
      }),
    ).resolves.toEqual({
      status: "success",
      message: "Your password has been updated.",
    });
    expect(updateUserMock).toHaveBeenCalledWith({ password: "new-passphrase" });
  });
});
