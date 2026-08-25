import "server-only";

import { AppError } from "@/lib/errors";
import { recordAdminAuditEvent } from "@/modules/admin/audit/server";
import { getAdminAuditEvents } from "@/modules/admin/audit/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireCurrentPlatformRole } from "@/modules/authorization/server/require-current-platform-role";

import type {
  AdminClaimReview,
  AdminClaimEvidence,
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
    const auditResult = await getAdminAuditEvents("import", "import_batch");
    type ImportAudit = NonNullable<AdminImportReview["audit"]>;
    const auditEntries: Array<readonly [string, ImportAudit]> = [];
    for (const event of auditResult.events) {
      const summary = event.summary ?? {};
      const sourceRunId =
        typeof summary.source_run_id === "string"
          ? summary.source_run_id
          : null;
      if (!sourceRunId) continue;
      auditEntries.push([
        sourceRunId,
        {
          actorProfileId: event.actor_profile_id,
          sourceType:
            typeof summary.source_type === "string"
              ? summary.source_type
              : null,
          sourceKey:
            typeof summary.source_key === "string" ? summary.source_key : null,
          sourceRunId,
          summary,
        },
      ]);
    }
    const auditsByRun = new Map<string, ImportAudit>(auditEntries);
    const imports: AdminImportReview[] = importRows.map((row) => ({
      ...row,
      provider: row.provider_id
        ? (providers.get(row.provider_id) ?? null)
        : null,
      audit: auditsByRun.get(row.source_run_id),
    }));
    const claims: AdminClaimReview[] = await Promise.all(
      claimRows.map(async (row) => {
        const evidenceResult = await client.rpc("get_admin_claim_evidence", {
          p_claim_id: row.id,
        });
        if (evidenceResult.error) throw evidenceResult.error;
        const evidence: AdminClaimEvidence[] = [];
        for (const item of evidenceResult.data ?? []) {
          const signed = await client.storage
            .from("provider-claim-evidence")
            .createSignedUrl(item.storage_path, 300);
          if (signed.error || !signed.data?.signedUrl) throw signed.error;
          evidence.push({ ...item, signed_url: signed.data.signedUrl });
        }
        return {
          ...row,
          provider: providers.get(row.provider_id) ?? null,
          evidence,
        };
      }),
    );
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
  const correlationId = crypto.randomUUID();
  if (!parsedId) {
    const audited = await recordAdminAuditEvent({
      action: "import",
      targetType: "import_record",
      outcome: "invalid",
      correlationId,
      summary: { reason: "invalid_record_id" },
    });
    return audited === false ? { status: "error" } : { status: "invalid" };
  }
  try {
    await requireCurrentPlatformRole("admin");
    const client = await createSupabaseServerClient();
    const { data, error } = await client.rpc("publish_provider_import_record", {
      p_record_id: parsedId,
    });
    if (error) {
      const audited = await recordAdminAuditEvent({
        action: "import",
        targetType: "import_record",
        targetId: parsedId,
        outcome: "failed",
        correlationId,
        summary: { reason: "publish_failed" },
      });
      if (audited === false) return { status: "error" };
      return { status: "error" };
    }
    if (typeof data !== "string") {
      const audited = await recordAdminAuditEvent({
        action: "import",
        targetType: "import_record",
        targetId: parsedId,
        outcome: "failed",
        correlationId,
        summary: { reason: "invalid_publish_result" },
      });
      return audited === false ? { status: "error" } : { status: "error" };
    }
    const slugResult = await client.rpc("get_published_provider_slug", {
      p_record_id: data,
    });
    if (typeof slugResult.data !== "string") {
      const audited = await recordAdminAuditEvent({
        action: "import",
        targetType: "import_record",
        targetId: parsedId,
        outcome: "failed",
        correlationId,
        summary: { reason: "missing_published_slug" },
      });
      return audited === false ? { status: "error" } : { status: "error" };
    }
    return { status: "success", providerSlug: slugResult.data };
  } catch (error) {
    const audited = await recordAdminAuditEvent({
      action: "import",
      targetType: "import_record",
      ...(parsedId ? { targetId: parsedId } : {}),
      outcome: "failed",
      correlationId,
      summary: { reason: "publish_exception" },
    });
    if (audited === false) return { status: "error" };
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
  reason?: unknown,
): Promise<{
  status: "success" | "invalid" | "forbidden" | "unauthenticated" | "error";
}> {
  const parsedId = parseAdminOperationId(claimId);
  const parsedDecision = parseClaimDecision(decision);
  const correlationId = crypto.randomUUID();
  if (!parsedId || !parsedDecision) {
    const audited = await recordAdminAuditEvent({
      action: "claim_review",
      targetType: "claim",
      ...(parsedId ? { targetId: parsedId } : {}),
      outcome: "invalid",
      correlationId,
      summary: { reason: "invalid_review_request" },
    });
    return audited === false ? { status: "error" } : { status: "invalid" };
  }
  try {
    await requireCurrentPlatformRole("admin");
    const client = await createSupabaseServerClient();
    const { data, error } = await client.rpc("review_provider_claim_request", {
      p_claim_id: parsedId,
      p_decision: parsedDecision,
      p_reason: typeof reason === "string" ? reason : undefined,
    });
    if (error) {
      const audited = await recordAdminAuditEvent({
        action: "claim_review",
        targetType: "claim",
        targetId: parsedId,
        outcome: "failed",
        correlationId,
        summary: { reason: "review_failed", decision: parsedDecision },
      });
      if (audited === false) return { status: "error" };
      return { status: "error" };
    }
    if (typeof data !== "string") {
      const audited = await recordAdminAuditEvent({
        action: "claim_review",
        targetType: "claim",
        targetId: parsedId,
        outcome: "failed",
        correlationId,
        summary: { reason: "invalid_review_result" },
      });
      return audited === false ? { status: "error" } : { status: "error" };
    }
    return { status: "success" };
  } catch (error) {
    const audited = await recordAdminAuditEvent({
      action: "claim_review",
      targetType: "claim",
      ...(parsedId ? { targetId: parsedId } : {}),
      outcome: "failed",
      correlationId,
      summary: { reason: "claim_review_exception" },
    });
    if (audited === false) return { status: "error" };
    if (error instanceof AppError) {
      if (error.code === "unauthenticated")
        return { status: "unauthenticated" };
      if (error.code === "forbidden") return { status: "forbidden" };
    }
    return { status: "error" };
  }
}
