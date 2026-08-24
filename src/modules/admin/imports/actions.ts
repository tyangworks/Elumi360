"use server";

import { requireCurrentPlatformRole } from "@/modules/authorization/server/require-current-platform-role";
import { recordAdminAuditEvent } from "@/modules/admin/audit/server";
import { ingestProviderImportRecord } from "@/modules/providers/import/server";
import { parseProviderCsv } from "./csv";
import type { ProviderCsvMapping } from "./mapping";

export async function previewProviderCsv(
  value: unknown,
  mapping: ProviderCsvMapping = {},
) {
  await requireCurrentPlatformRole("admin");
  return typeof value === "string"
    ? parseProviderCsv(value, mapping)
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
  mapping: ProviderCsvMapping,
  sourceType: unknown,
  sourceUrl: unknown,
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
      ? parseProviderCsv(value, mapping)
      : {
          headers: [],
          rows: [],
          errors: ["invalid_file"],
          fatalErrors: ["invalid_file"],
          rowErrors: [],
        };
  const normalizedSourceType =
    typeof sourceType === "string" && /^[a-z0-9-]{1,40}$/u.test(sourceType)
      ? sourceType
      : "csv";
  const normalizedSourceKey = `operator-${normalizedSourceType}`;
  const normalizedSourceRunId = crypto.randomUUID();
  const sourceUrlText = typeof sourceUrl === "string" ? sourceUrl.trim() : "";
  const normalizedSourceUrl = sourceUrlText
    ? /^https?:\/\/[^\s]+$/iu.test(sourceUrlText)
      ? sourceUrlText
      : null
    : null;
  if (preview.fatalErrors.length) {
    const audited = await auditImport("invalid", {
      reason: "preview_rejected",
      total_rows: preview.rows.length + preview.rowErrors.length,
      source_type: normalizedSourceType,
      source_key: normalizedSourceKey,
      source_run_id: normalizedSourceRunId,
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
      providerLinks: [],
    };
  }
  if (sourceUrlText && !normalizedSourceUrl) {
    const audited = await auditImport("invalid", {
      reason: "invalid_source_url",
      total_rows: preview.rows.length,
      source_type: normalizedSourceType,
      source_key: normalizedSourceKey,
      source_run_id: normalizedSourceRunId,
    });
    return {
      preview,
      committed: 0,
      duplicate: 0,
      skipped: preview.rows.length,
      failed: audited === false ? 1 : 0,
      auditError: audited === false,
      outcomes: preview.rows.map((row) => ({
        rowNumber: row.rowNumber,
        status: "invalid",
        errors: ["invalid_source_url"],
      })),
      quality: await getProviderImportQuality(),
      sourceKey: normalizedSourceKey,
      sourceRunId: normalizedSourceRunId,
      providerLinks: [],
    };
  }
  let committed = 0;
  let duplicate = 0;
  let skipped = 0;
  let failed = 0;
  const outcomes: Array<{
    rowNumber: number;
    status: string;
    errors: string[];
  }> = [];
  const providerSlugs: string[] = [];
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
        record: {
          ...row.source,
          sourceUrl: row.source.sourceUrl || normalizedSourceUrl,
        },
      });
      if (result.outcome === "existing" || result.status === "duplicate")
        duplicate += 1;
      else if (result.status === "invalid") skipped += 1;
      else if (result.status === "pending") committed += 1;
      else failed += 1;
      if (result.normalized.normalizedSlug)
        providerSlugs.push(result.normalized.normalizedSlug);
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
  const providerLinks = [...new Set(providerSlugs)].flatMap((slug) => {
    const provider = quality.find(
      (record) => record.provider?.slug === slug,
    )?.provider;
    return provider ? [{ id: provider.id, slug: provider.slug }] : [];
  });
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
    source_type: normalizedSourceType,
    source_key: normalizedSourceKey,
    source_run_id: normalizedSourceRunId,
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
    sourceKey: normalizedSourceKey,
    sourceRunId: normalizedSourceRunId,
    providerSlugs: [...new Set(providerSlugs)],
    providerLinks,
  };
}

export async function getProviderImportQuality() {
  await requireCurrentPlatformRole("admin");
  const { getAdminOperations } =
    await import("@/modules/admin/operations/server");
  return (await getAdminOperations()).imports;
}
