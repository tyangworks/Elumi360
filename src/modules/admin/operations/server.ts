import "server-only";

import { AppError } from "@/lib/errors";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireCurrentPlatformRole } from "@/modules/authorization/server/require-current-platform-role";

import type {
  AdminClaimReview,
  AdminImportReview,
  AdminOperationsResult,
} from "./types";
import { parseAdminOperationId, parseClaimDecision } from "./types";

export async function getAdminOperations(): Promise<AdminOperationsResult> {
  try {
    await requireCurrentPlatformRole("admin");
    const client = await createSupabaseServerClient();
    const [importsResult, claimsResult] = await Promise.all([
      client.rpc("get_admin_import_records"),
      client.rpc("get_admin_claim_requests"),
    ]);
    if (importsResult.error || claimsResult.error) {
      return { imports: [], claims: [], error: true };
    }

    const importRows = importsResult.data ?? [];
    const claimRows = claimsResult.data ?? [];
    const providerIds = [
      ...new Set(
        [...importRows, ...claimRows]
          .map((row) => row.provider_id)
          .filter((id): id is string => typeof id === "string"),
      ),
    ];
    const providersResult = providerIds.length
      ? await client
          .from("providers")
          .select("id,slug,name,status")
          .in("id", providerIds)
      : { data: [], error: null };
    if (providersResult.error) return { imports: [], claims: [], error: true };

    const providers = new Map(
      (providersResult.data ?? []).map((provider) => [provider.id, provider]),
    );
    const imports: AdminImportReview[] = importRows.map((row) => ({
      ...row,
      provider: row.provider_id
        ? (providers.get(row.provider_id) ?? null)
        : null,
    }));
    const claims: AdminClaimReview[] = claimRows.map((row) => ({
      ...row,
      provider: providers.get(row.provider_id) ?? null,
    }));
    return { imports, claims, error: false };
  } catch {
    return { imports: [], claims: [], error: true };
  }
}

export async function publishAdminImportRecord(recordId: unknown): Promise<{
  status: "success" | "invalid" | "forbidden" | "unauthenticated" | "error";
  providerSlug?: string;
}> {
  const parsedId = parseAdminOperationId(recordId);
  if (!parsedId) return { status: "invalid" };
  try {
    await requireCurrentPlatformRole("admin");
    const client = await createSupabaseServerClient();
    const { data, error } = await client.rpc("publish_provider_import_record", {
      p_record_id: parsedId,
    });
    if (error) return { status: "error" };
    if (typeof data !== "string") return { status: "error" };
    const slugResult = await client.rpc("get_published_provider_slug", {
      p_record_id: data,
    });
    return typeof slugResult.data === "string"
      ? { status: "success", providerSlug: slugResult.data }
      : { status: "error" };
  } catch (error) {
    if (error instanceof AppError) {
      if (error.code === "unauthenticated")
        return { status: "unauthenticated" };
      if (error.code === "forbidden") return { status: "forbidden" };
    }
    return { status: "error" };
  }
}

export async function reviewAdminClaim(
  claimId: unknown,
  decision: unknown,
): Promise<{
  status: "success" | "invalid" | "forbidden" | "unauthenticated" | "error";
}> {
  const parsedId = parseAdminOperationId(claimId);
  const parsedDecision = parseClaimDecision(decision);
  if (!parsedId || !parsedDecision) return { status: "invalid" };
  try {
    await requireCurrentPlatformRole("admin");
    const client = await createSupabaseServerClient();
    const { data, error } = await client.rpc("review_provider_claim_request", {
      p_claim_id: parsedId,
      p_decision: parsedDecision,
    });
    if (error) return { status: "error" };
    return typeof data === "string"
      ? { status: "success" }
      : { status: "error" };
  } catch (error) {
    if (error instanceof AppError) {
      if (error.code === "unauthenticated")
        return { status: "unauthenticated" };
      if (error.code === "forbidden") return { status: "forbidden" };
    }
    return { status: "error" };
  }
}
