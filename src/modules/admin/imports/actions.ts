"use server";

import { requireCurrentPlatformRole } from "@/modules/authorization/server/require-current-platform-role";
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
  if (preview.fatalErrors.length)
    return {
      preview,
      committed: 0,
      duplicate: 0,
      skipped: preview.rows.length + preview.rowErrors.length,
      failed: 0,
      outcomes: preview.rowErrors.map(({ rowNumber, error }) => ({
        rowNumber,
        status: "invalid",
        errors: [error],
      })),
      quality: await getProviderImportQuality(),
    };
  let committed = 0;
  let duplicate = 0;
  let skipped = 0;
  let failed = 0;
  const normalizedSourceKey =
    typeof sourceKey === "string" ? sourceKey.trim() : "";
  const normalizedSourceRunId =
    typeof sourceRunId === "string" ? sourceRunId.trim() : "";
  if (!normalizedSourceKey || !normalizedSourceRunId) {
    return {
      preview,
      committed: 0,
      duplicate: 0,
      skipped: preview.rows.length + preview.rowErrors.length,
      failed: preview.rows.length,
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
  return { preview, committed, duplicate, skipped, failed, outcomes, quality };
}

export async function getProviderImportQuality() {
  await requireCurrentPlatformRole("admin");
  const { getAdminOperations } =
    await import("@/modules/admin/operations/server");
  return (await getAdminOperations()).imports;
}
