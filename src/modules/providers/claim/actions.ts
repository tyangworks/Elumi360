"use server";

import { submitProviderClaim as submitClaim } from "./server";
import type { ProviderClaimActionState } from "./types";

export async function submitProviderClaim(
  providerId: unknown,
): Promise<ProviderClaimActionState> {
  const result = await submitClaim(providerId);
  switch (result.status) {
    case "success":
      return { status: "success", message: "Provider claim submitted." };
    case "duplicate":
      return {
        status: "duplicate",
        message: "Provider claim already pending.",
      };
    case "unauthenticated":
      return {
        status: "unauthenticated",
        message: "Authentication is required.",
      };
    case "invalid":
      return { status: "invalid", message: "The Provider claim is invalid." };
    case "unavailable":
      return {
        status: "unavailable",
        message: "This Provider is unavailable.",
      };
    default:
      return {
        status: "error",
        message: "We could not submit the Provider claim.",
      };
  }
}
