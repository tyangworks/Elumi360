import { describe, expect, it, vi } from "vitest";

const submitClaim = vi.fn();

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("../server", () => ({ submitProviderClaim: submitClaim }));

describe("Provider claim action", () => {
  it.each([
    ["success", "Provider claim submitted."],
    ["duplicate", "Provider claim already pending."],
    ["unauthenticated", "Authentication is required."],
    ["invalid", "The Provider claim is invalid."],
    ["unavailable", "This Provider is unavailable."],
    ["error", "We could not submit the Provider claim."],
  ] as const)(
    "maps %s to a safe localized message",
    async (status, message) => {
      submitClaim.mockResolvedValue({
        status,
        ...(status === "success" ? { claim: {} } : {}),
      });
      const { submitProviderClaim } = await import("../actions");
      await expect(submitProviderClaim("provider-id")).resolves.toEqual({
        status,
        message,
      });
    },
  );
});
