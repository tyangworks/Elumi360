"use server";

import { revalidatePath } from "next/cache";

import { publishAdminImportRecord, reviewAdminClaim } from "./server";
import {
  parseAdminOperationId,
  parseClaimDecision,
  type AdminOperationActionState,
} from "./types";

function resultState(
  result: Awaited<ReturnType<typeof publishAdminImportRecord>>,
): AdminOperationActionState {
  switch (result.status) {
    case "success":
      revalidatePath("/admin/operations");
      revalidatePath("/providers");
      if (result.providerSlug)
        revalidatePath(`/providers/${result.providerSlug}`);
      return { status: "success", message: "Admin operation completed." };
    case "invalid":
      return { status: "invalid", message: "The admin operation is invalid." };
    case "forbidden":
      return {
        status: "forbidden",
        message: "Admin authorization is required.",
      };
    case "unauthenticated":
      return {
        status: "unauthenticated",
        message: "Admin authorization is required.",
      };
    default:
      return {
        status: "error",
        message: "We could not complete the admin operation.",
      };
  }
}

export async function publishProviderImportRecord(
  recordId: unknown,
): Promise<AdminOperationActionState> {
  if (!parseAdminOperationId(recordId)) {
    return { status: "invalid", message: "The admin operation is invalid." };
  }
  return resultState(await publishAdminImportRecord(recordId));
}

export async function reviewProviderClaimRequest(
  claimId: unknown,
  decision: unknown,
): Promise<AdminOperationActionState> {
  if (!parseAdminOperationId(claimId) || !parseClaimDecision(decision)) {
    return { status: "invalid", message: "The admin operation is invalid." };
  }
  return resultState(await reviewAdminClaim(claimId, decision));
}
