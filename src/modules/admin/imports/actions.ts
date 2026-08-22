"use server";

import { requireCurrentPlatformRole } from "@/modules/authorization/server/require-current-platform-role";
import { recordAdminAuditEvent } from "@/modules/admin/audit/server";
import { ingestProviderImportRecord } from "@/modules/providers/import/server";
import { parseProviderCsv } from "./csv";

export async function previewProviderCsv(value: unknown) {
  await requireCurrentPlatformRole("admin");
  return typeof value === "string"
    ? parseProviderCsv(value)
    : {
        headers: [],
        rows: [],
        errors: ["invalid_file"],
        fatalErrors: ["invalid_file"],
        rowErrors: [],
      };
}

export async function commitProviderCsv(
  value: unknown,
  sourceKey: unknown,
  sourceRunId: unknown,
) {
  await requireCurrentPlatformRole("admin");
  const correlationId = crypto.randomUUID();
  const auditImport = async (
    outcome: "success" | "duplicate" | "invalid" | "failed",
    summary: Record<string, unknown>,
  ) =>
    recordAdminAuditEvent({
      action: "import",
      targetType: "import_batch",
      outcome,
      correlationId,
      summary,
    });
  const preview =
    typeof value === "string"
      ? parseProviderCsv(value)
      : {
          headers: [],
          rows: [],
          errors: ["invalid_file"],
          fatalErrors: ["invalid_file"],
          rowErrors: [],
        };
  if (preview.fatalErrors.length) {
    const audited = await auditImport("invalid", {
      reason: "preview_rejected",
      total_rows: preview.rows.length + preview.rowErrors.length,
    });
    return {
      preview,
      committed: 0,
      duplicate: 0,
      skipped: preview.rows.length + preview.rowErrors.length,
      failed: audited === false ? 1 : 0,
      auditError: audited === false,
      outcomes: preview.rowErrors.map(({ rowNumber, error }) => ({
        rowNumber,
        status: "invalid",
        errors: [error],
      })),
      quality: await getProviderImportQuality(),
    };
  }
  let committed = 0;
  let duplicate = 0;
  let skipped = 0;
  let failed = 0;
  const normalizedSourceKey =
    typeof sourceKey === "string" ? sourceKey.trim() : "";
  const normalizedSourceRunId =
    typeof sourceRunId === "string" ? sourceRunId.trim() : "";
  if (!normalizedSourceKey || !normalizedSourceRunId) {
    const audited = await auditImport("invalid", {
      reason: "missing_source_identity",
      total_rows: preview.rows.length + preview.rowErrors.length,
    });
    return {
      preview,
      committed: 0,
      duplicate: 0,
      skipped: preview.rows.length + preview.rowErrors.length,
      failed: preview.rows.length + (audited === false ? 1 : 0),
      auditError: audited === false,
      outcomes: preview.rowErrors.map(({ rowNumber, error }) => ({
        rowNumber,
        status: "invalid",
        errors: [error],
      })),
      quality: await getProviderImportQuality(),
    };
  }
  const outcomes: Array<{
    rowNumber: number;
    status: string;
    errors: string[];
  }> = [];
  for (const { rowNumber, error } of preview.rowErrors) {
    skipped += 1;
    outcomes.push({ rowNumber, status: "invalid", errors: [error] });
  }
  for (const row of preview.rows) {
    if (row.normalized.validationErrors.length) {
      skipped += 1;
      outcomes.push({
        rowNumber: row.rowNumber,
        status: "invalid",
        errors: [...row.normalized.validationErrors],
      });
      continue;
    }
    try {
      const result = await ingestProviderImportRecord({
        sourceKey: normalizedSourceKey,
        sourceRunId: normalizedSourceRunId,
        record: row.source,
      });
      if (result.outcome === "existing" || result.status === "duplicate")
        duplicate += 1;
      else if (result.status === "invalid") skipped += 1;
      else if (result.status === "pending") committed += 1;
      else failed += 1;
      outcomes.push({
        rowNumber: row.rowNumber,
        status: result.status,
        errors: [...result.validationErrors],
      });
    } catch {
      failed += 1;
      outcomes.push({
        rowNumber: row.rowNumber,
        status: "failed",
        errors: ["import_failed"],
      });
    }
  }
  const quality = await getProviderImportQuality();
  const outcome =
    failed > 0
      ? "failed"
      : duplicate > 0 && committed === 0
        ? "duplicate"
        : skipped > 0 && committed === 0
          ? "invalid"
          : "success";
  const audited = await auditImport(outcome, {
    total_rows: preview.rows.length + preview.rowErrors.length,
    committed,
    duplicate,
    skipped,
    failed,
  });
  return {
    preview,
    committed,
    duplicate,
    skipped,
    failed: failed + (audited === false ? 1 : 0),
    auditError: audited === false,
    outcomes,
    quality,
  };
}

export async function getProviderImportQuality() {
  await requireCurrentPlatformRole("admin");
  const { getAdminOperations } =
    await import("@/modules/admin/operations/server");
  return (await getAdminOperations()).imports;
}
