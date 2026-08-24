"use client";

import { useState, useTransition } from "react";
import { commitProviderCsv, previewProviderCsv } from "../actions";
import type { ImportPreview } from "../csv";
import type { AdminImportReview } from "@/modules/admin/operations/types";

export function ImportWorkbench({
  messages,
  qualityRecords,
}: {
  messages: Record<string, string>;
  qualityRecords?: readonly AdminImportReview[];
}) {
  const [csv, setCsv] = useState("");
  const [sourceKey, setSourceKey] = useState("admin-csv");
  const [sourceRunId, setSourceRunId] = useState("");
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [summary, setSummary] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [fileError, setFileError] = useState<string | null>(null);
  const [quality, setQuality] = useState(qualityRecords ?? []);
  const previewIt = () =>
    startTransition(async () => setPreview(await previewProviderCsv(csv)));
  const commitIt = () =>
    startTransition(async () => {
      const result = await commitProviderCsv(csv, sourceKey, sourceRunId);
      setPreview(result.preview);
      setQuality(result.quality);
      const summary = messages.adminImportSummary
        .replace("{committed}", String(result.committed))
        .replace("{duplicate}", String(result.duplicate))
        .replace("{skipped}", String(result.skipped))
        .replace("{failed}", String(result.failed));
      setSummary(
        result.auditError
          ? `${summary} ${messages.adminImportAuditFailure}`
          : summary,
      );
    });
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <label className="border-border cursor-pointer rounded-md border px-4 py-2">
          {messages.adminImportChooseFile}
          <input
            accept=".csv,text/csv"
            className="sr-only"
            type="file"
            onChange={(event) => {
              const file = event.target.files?.[0];
              setFileError(null);
              if (!file) return;
              if (!file.name.toLowerCase().endsWith(".csv")) {
                setFileError(messages.adminImportUnsupportedFile);
                return;
              }
              if (file.size > 1_000_000) {
                setFileError(messages.adminImportFileTooLarge);
                return;
              }
              void file.text().then((text) => {
                if (text.includes("\uFFFD")) {
                  setFileError(messages.adminImportUnsupportedEncoding);
                  return;
                }
                setCsv(text);
              });
            }}
          />
        </label>
        <button
          className="border-border rounded-md border px-4 py-2"
          type="button"
          onClick={() => {
            const blob = new Blob([`${IMPORT_TEMPLATE}\n`], {
              type: "text/csv;charset=utf-8",
            });
            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = url;
            link.download = "elumi360-provider-import-template.csv";
            link.click();
            URL.revokeObjectURL(url);
          }}
        >
          {messages.adminImportDownloadTemplate}
        </button>
      </div>
      {fileError ? <p role="alert">{fileError}</p> : null}
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1">
          {messages.adminImportSourceKey}
          <input
            value={sourceKey}
            onChange={(e) => setSourceKey(e.target.value)}
            className="border-border min-h-10 rounded-md border px-3"
          />
        </label>
        <label className="grid gap-1">
          {messages.adminImportRunId}
          <input
            value={sourceRunId}
            onChange={(e) => setSourceRunId(e.target.value)}
            placeholder="required for commit"
            className="border-border min-h-10 rounded-md border px-3"
          />
        </label>
      </div>
      <label className="grid gap-1">
        {messages.adminImportCsvLabel}
        <textarea
          value={csv}
          onChange={(e) => setCsv(e.target.value)}
          rows={10}
          className="border-border rounded-md border p-3 font-mono text-sm"
          placeholder="contract_version,source_record_id,name,slug,locations\nprovider-intake-v1,row-1,Example Provider,example-provider,[]"
        />
      </label>
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          disabled={pending}
          onClick={previewIt}
          className="bg-accent rounded-md px-4 py-2 font-semibold text-white"
        >
          {messages.adminImportPreview}
        </button>
        <button
          type="button"
          disabled={pending || !sourceRunId.trim() || !preview}
          onClick={commitIt}
          className="border-border rounded-md border px-4 py-2"
        >
          {messages.adminImportCommit}
        </button>
      </div>
      {summary ? <p role="status">{summary}</p> : null}
      {preview ? (
        <section
          aria-live="polite"
          className="border-border rounded-xl border p-4"
        >
          <p>
            {preview.rows.length} rows · {preview.errors.length} file/duplicate
            errors
          </p>
          {preview.errors.length ? (
            <ul className="text-red-700">
              {preview.errors.map((error) => (
                <li key={error}>{localizeImportError(error, messages)}</li>
              ))}
            </ul>
          ) : null}
          <ul className="mt-3 space-y-2">
            {preview.rows.slice(0, 25).map((row) => (
              <li
                key={row.rowNumber}
                className="border-border rounded-md border p-2 text-sm"
              >
                Row {row.rowNumber}:{" "}
                {row.normalized.normalizedName ?? "missing name"} —{" "}
                {row.normalized.validationErrors.length
                  ? messages.adminImportNeedsReview.replace(
                      "{errors}",
                      messages.adminImportQualityRemediation,
                    )
                  : messages.adminImportReady}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <section
        className="border-border rounded-xl border p-4"
        aria-labelledby="quality-title"
      >
        <h2 className="text-xl font-medium" id="quality-title">
          {messages.adminImportQuality}
        </h2>
        {!quality.length ? (
          <p className="text-muted mt-2">{messages.adminImportQualityEmpty}</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {quality.map((record) => (
              <li
                className="border-border rounded-md border p-3 text-sm"
                key={record.id}
              >
                <strong>
                  {record.normalized_name ?? record.source_record_id}
                </strong>
                {" · "}
                {localizeStatus(record.status, messages)}
                {" · "}
                {record.source_key}/{record.source_run_id}
                {record.validation_errors &&
                Array.isArray(record.validation_errors) ? (
                  <p className="text-muted">
                    {messages.adminImportQualityRemediation}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

const IMPORT_TEMPLATE =
  "contract_version,source_record_id,name,slug,locations,description,name_zh,logo_url,cover_image_url";

function localizeStatus(status: string, messages: Record<string, string>) {
  if (status === "pending") return messages.adminImportStatusPending;
  if (status === "duplicate") return messages.adminImportStatusDuplicate;
  if (status === "invalid") return messages.adminImportStatusInvalid;
  if (status === "published") return messages.adminImportStatusPublished;
  return messages.adminImportQualityRemediation;
}

function localizeImportError(error: string, messages: Record<string, string>) {
  if (error === "too_many_rows") return messages.adminImportTooManyRows;
  if (error === "file_too_large") return messages.adminImportFileTooLarge;
  if (error === "unsupported_encoding")
    return messages.adminImportUnsupportedEncoding;
  return messages.adminImportQualityRemediation;
}
