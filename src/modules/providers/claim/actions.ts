"use server";

import { revalidatePath } from "next/cache";
import {
  resubmitProviderClaim as resubmitClaim,
  submitProviderClaim as submitClaim,
} from "./server";
import type { ProviderClaimActionState } from "./types";

export async function submitProviderClaim(
  providerId: unknown,
  declaration?: unknown,
  evidence?: File | null,
): Promise<ProviderClaimActionState> {
  const result = await submitClaim(providerId, declaration, evidence);
  if (result.status === "success") {
    revalidatePath("/provider");
    revalidatePath("/account/provider-claims");
  }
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

export async function resubmitProviderClaim(
  claimId: unknown,
  declaration?: unknown,
  applicantNote?: unknown,
  evidence?: File | null,
): Promise<ProviderClaimActionState> {
  const result = await resubmitClaim(
    claimId,
    declaration,
    applicantNote,
    evidence,
  );
  if (result.status === "success") {
    revalidatePath("/provider");
    revalidatePath("/account/provider-claims");
  }
  switch (result.status) {
    case "success":
      return { status: "success", message: "Provider claim resubmitted." };
    case "unauthenticated":
      return {
        status: "unauthenticated",
        message: "Authentication is required.",
      };
    case "invalid":
      return { status: "invalid", message: "The Provider claim is invalid." };
    default:
      return {
        status: "error",
        message: "We could not resubmit the Provider claim.",
      };
  }
}
