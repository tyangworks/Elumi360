"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { commitProviderCsv, previewProviderCsv } from "../actions";
import {
  MAPPABLE_PROVIDER_FIELDS,
  mappingForParser,
  mappingNeedsDecision,
  suggestProviderCsvMappings,
  type ProviderCsvMapping,
} from "../mapping";
import type { ImportPreview } from "../csv";
import type { AdminImportReview } from "@/modules/admin/operations/types";

type Stage = "upload" | "mapping" | "preview" | "result";
type Filter = "all" | "ready" | "review" | "duplicate" | "invalid";
const IMPORT_TEMPLATE =
  "name,description,website_url,locations\nExample Provider,Example description,https://example.test,[]";
const STAGE_KEYS = [
  "adminImportUploadStage",
  "adminImportMappingStage",
  "adminImportPreviewStage",
  "adminImportResultStage",
] as const;
const FILTER_KEYS = [
  "adminImportFilterAll",
  "adminImportFilterReady",
  "adminImportFilterReview",
  "adminImportFilterDuplicate",
  "adminImportFilterInvalid",
] as const;

export function ImportWorkbench({
  messages,
  qualityRecords,
}: {
  messages: Record<string, string>;
  qualityRecords?: readonly AdminImportReview[];
}) {
  const [csv, setCsv] = useState("");
  const [fileName, setFileName] = useState("");
  const [sourceType, setSourceType] = useState("csv");
  const [sourceUrl, setSourceUrl] = useState("");
  const [stage, setStage] = useState<Stage>("upload");
  const [mapping, setMapping] = useState<ProviderCsvMapping>({});
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [summary, setSummary] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const [pending, startTransition] = useTransition();
  const [fileError, setFileError] = useState<string | null>(null);
  const [quality, setQuality] = useState(qualityRecords ?? []);
  const [providerLinks, setProviderLinks] = useState<
    readonly { id: string; slug: string }[]
  >([]);
  const history = useMemo(() => {
    const grouped = new Map<
      string,
      {
        createdAt: string;
        sourceType: string;
        count: number;
        status: string;
        actorProfileId: string | null;
        sourceKey: string;
        sourceRunId: string;
        sourceUrl: string | null;
        sourceRecordIds: string[];
        records: AdminImportReview[];
      }
    >();
    for (const record of quality) {
      const current = grouped.get(record.source_run_id);
      grouped.set(record.source_run_id, {
        createdAt: current?.createdAt ?? record.created_at,
        sourceType:
          current?.sourceType ??
          record.audit?.sourceType ??
          record.source_key.replace(/^operator-/u, ""),
        count: (current?.count ?? 0) + 1,
        status: record.status,
        actorProfileId:
          current?.actorProfileId ?? record.audit?.actorProfileId ?? null,
        sourceKey: current?.sourceKey ?? record.source_key,
        sourceRunId: current?.sourceRunId ?? record.source_run_id,
        sourceUrl: current?.sourceUrl ?? record.source_url,
        sourceRecordIds: [
          ...(current?.sourceRecordIds ?? []),
          record.source_record_id,
        ],
        records: [...(current?.records ?? []), record],
      });
    }
    return [...grouped.values()];
  }, [quality]);
  const suggestions = useMemo(
    () =>
      suggestProviderCsvMappings(
        csv ? (csv.split(/\r?\n/u)[0] ?? "").split(",") : [],
      ),
    [csv],
  );
  const parserMapping = mappingForParser(suggestions, mapping);
  const readFile = (file: File | undefined) => {
    setFileError(null);
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".csv"))
      return setFileError(messages.adminImportUnsupportedFile);
    if (file.size > 1_000_000)
      return setFileError(messages.adminImportFileTooLarge);
    setFileName(file.name);
    const reader = new FileReader();
    reader.onerror = () =>
      setFileError(messages.adminImportUnsupportedEncoding);
    reader.onload = () => {
      const text = typeof reader.result === "string" ? reader.result : "";
      if (text.includes("\uFFFD"))
        return setFileError(messages.adminImportUnsupportedEncoding);
      setCsv(text);
      setMapping({});
      setPreview(null);
      setSummary(null);
      setStage("upload");
    };
    reader.readAsText(file);
  };
  const continueToMapping = () => {
    if (!csv) return setFileError(messages.adminImportNoFile);
    setStage("mapping");
  };
  const continueToPreview = () => {
    if (mappingNeedsDecision(suggestions, mapping))
      return setFileError(messages.adminImportMappingRequired);
    setFileError(null);
    startTransition(async () => {
      setPreview(await previewProviderCsv(csv, parserMapping));
      setStage("preview");
    });
  };
  const commit = () => {
    if (sourceUrl.trim() && !/^https?:\/\/[^\s]+$/iu.test(sourceUrl.trim()))
      return setFileError(messages.adminImportSourceUrlInvalid);
    startTransition(async () => {
      const result = await commitProviderCsv(
        csv,
        parserMapping,
        sourceType,
        sourceUrl,
      );
      setPreview(result.preview);
      setQuality(result.quality);
      setProviderLinks(result.providerLinks ?? []);
      setSummary(
        messages.adminImportSummary
          .replace("{committed}", String(result.committed))
          .replace("{duplicate}", String(result.duplicate))
          .replace("{skipped}", String(result.skipped))
          .replace("{failed}", String(result.failed)),
      );
      setStage("result");
    });
  };
  return (
    <div className="space-y-6">
      <nav
        aria-label={messages.adminImportWorkbench}
        className="flex flex-wrap gap-2 text-sm"
      >
        {STAGE_KEYS.map((key, index) => (
          <span
            className={
              stage ===
              (["upload", "mapping", "preview", "result"] as const)[index]
                ? "font-semibold"
                : "text-muted"
            }
            key={key}
          >
            {index + 1}. {messages[key]}
          </span>
        ))}
      </nav>
      {stage === "upload" ? (
        <section
          className="border-border space-y-4 rounded-xl border border-dashed p-4"
          aria-label={messages.adminImportUploadHint}
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            event.preventDefault();
            readFile(event.dataTransfer.files?.[0]);
          }}
        >
          <p>{messages.adminImportUploadHint}</p>
          <div className="flex flex-wrap gap-3">
            <label className="border-border cursor-pointer rounded-md border px-4 py-2">
              {messages.adminImportChooseFile}
              <input
                data-testid="provider-import-file"
                accept=".csv,text/csv"
                className="sr-only"
                type="file"
                onChange={(event) => readFile(event.target.files?.[0])}
              />
            </label>
            <button
              aria-label={messages.adminImportDownloadTemplate}
              className="border-border rounded-md border px-4 py-2"
              type="button"
              onClick={() => {
                const url = URL.createObjectURL(
                  new Blob([`${IMPORT_TEMPLATE}\n`], {
                    type: "text/csv;charset=utf-8",
                  }),
                );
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
          <label className="grid max-w-md gap-1">
            {messages.adminImportSourceType}
            <select
              className="border-border min-h-10 rounded-md border px-3"
              value={sourceType}
              onChange={(event) => setSourceType(event.target.value)}
            >
              <option value="csv">CSV</option>
            </select>
          </label>
          <label className="grid max-w-md gap-1">
            {messages.adminImportSourceUrl} ({messages.adminImportOptional})
            <input
              className="border-border min-h-10 rounded-md border px-3"
              type="url"
              value={sourceUrl}
              onChange={(event) => setSourceUrl(event.target.value)}
            />
          </label>
          {fileName ? (
            <p>
              {messages.adminImportSelectedFile}: {fileName}
            </p>
          ) : null}
          <p className="text-muted text-sm">
            {messages.adminImportNoTechnicalInputs}
          </p>
          <button
            className="bg-accent rounded-md px-4 py-2 font-semibold text-white"
            type="button"
            disabled={!csv}
            onClick={continueToMapping}
          >
            {messages.adminImportContinue}
          </button>
        </section>
      ) : null}
      {stage === "mapping" ? (
        <section className="border-border space-y-4 rounded-xl border p-4">
          <h2 className="text-xl font-medium">
            {messages.adminImportMappingTitle}
          </h2>
          <p>{messages.adminImportMappingDescription}</p>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr>
                  <th>{messages.adminImportInputColumn}</th>
                  <th>{messages.adminImportCanonicalField}</th>
                  <th>{messages.adminImportHighConfidence}</th>
                </tr>
              </thead>
              <tbody>
                {suggestions.map((suggestion) => (
                  <tr key={suggestion.header}>
                    <td className="py-2">{suggestion.header}</td>
                    <td className="py-2">
                      <select
                        className="border-border rounded-md border px-2 py-1"
                        value={
                          mapping[suggestion.header] ?? suggestion.target ?? ""
                        }
                        disabled={suggestion.confidence === "system"}
                        onChange={(event) =>
                          setMapping((current) => ({
                            ...current,
                            [suggestion.header]: event.target.value || null,
                          }))
                        }
                      >
                        <option value="">
                          {suggestion.confidence === "system"
                            ? messages.adminImportIgnoreColumn
                            : messages.adminImportChooseField}
                        </option>
                        {MAPPABLE_PROVIDER_FIELDS.map((field) => (
                          <option key={field} value={field}>
                            {field}
                          </option>
                        ))}
                        <option value="">
                          {messages.adminImportIgnoreColumn}
                        </option>
                      </select>
                    </td>
                    <td className="py-2">
                      {suggestion.confidence === "high"
                        ? messages.adminImportHighConfidence
                        : suggestion.confidence === "system"
                          ? messages.adminImportIgnoreColumn
                          : messages.adminImportNeedsDecision}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {fileError ? <p role="alert">{fileError}</p> : null}
          <div className="flex gap-3">
            <button
              className="border-border rounded-md border px-4 py-2"
              type="button"
              onClick={() => setStage("upload")}
            >
              {messages.adminImportBack}
            </button>
            <button
              className="bg-accent rounded-md px-4 py-2 font-semibold text-white"
              type="button"
              disabled={pending}
              onClick={continueToPreview}
            >
              {messages.adminImportContinue}
            </button>
          </div>
        </section>
      ) : null}
      {stage === "preview" || stage === "result" ? (
        <section
          className="border-border space-y-4 rounded-xl border p-4"
          aria-live="polite"
        >
          <h2 className="text-xl font-medium">
            {stage === "result"
              ? messages.adminImportCommitSummary
              : messages.adminImportPreviewTitle}
          </h2>
          {summary ? <p role="status">{summary}</p> : null}
          {preview ? (
            <>
              <div className="flex flex-wrap gap-2">
                {FILTER_KEYS.map((key, index) => {
                  const item = (
                    ["all", "ready", "review", "duplicate", "invalid"] as const
                  )[index];
                  return (
                    <button
                      className={
                        filter === item
                          ? "bg-accent rounded px-3 py-1 text-white"
                          : "border-border rounded border px-3 py-1"
                      }
                      key={key}
                      type="button"
                      onClick={() => setFilter(item)}
                    >
                      {messages[key]}
                    </button>
                  );
                })}
              </div>
              {preview.fatalErrors.length ? (
                <div
                  className="space-y-1 rounded-md border border-red-300 bg-red-50 p-3 text-red-900"
                  role="alert"
                >
                  <strong>{messages.adminImportFatalError}</strong>
                  <ul>
                    {preview.fatalErrors.map((error) => (
                      <li key={error}>
                        {localizeImportError(error, messages)}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {preview.errors.length ? (
                <div className="space-y-1 rounded-md border border-amber-300 bg-amber-50 p-3 text-amber-950">
                  <strong>{messages.adminImportWarnings}</strong>
                  <ul>
                    {preview.errors.map((error) => (
                      <li key={error}>
                        {localizeImportError(error, messages)}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              <p>
                {preview.rows.length} rows · {preview.errors.length} warnings ·{" "}
                {preview.fatalErrors.length} fatal errors
              </p>
              <ul className="space-y-2">
                {preview.rows
                  .filter((row) => {
                    const invalid = row.normalized.validationErrors.length > 0;
                    const duplicate = preview.errors.includes(
                      `row_${row.rowNumber}_duplicate`,
                    );
                    const kind = invalid
                      ? "invalid"
                      : duplicate
                        ? "duplicate"
                        : row.normalized.validationWarnings.length
                          ? "review"
                          : "ready";
                    return filter === "all" || kind === filter;
                  })
                  .map((row) => (
                    <li
                      className="border-border rounded-md border p-2 text-sm"
                      key={row.rowNumber}
                    >
                      Row {row.rowNumber}:{" "}
                      {row.normalized.normalizedName ?? "missing name"} —{" "}
                      {row.normalized.validationErrors.length
                        ? messages.adminImportInvalidRow
                        : row.normalized.validationWarnings.length
                          ? messages.adminImportNeedsReview.replace(
                              "{errors}",
                              row.normalized.validationWarnings.join(", "),
                            )
                          : preview.errors.includes(
                                `row_${row.rowNumber}_duplicate`,
                              )
                            ? messages.adminImportPossibleDuplicate
                            : messages.adminImportReadyRow}
                    </li>
                  ))}
                {(filter === "all" || filter === "invalid") &&
                  preview.rowErrors.map((row) => (
                    <li
                      className="rounded-md border border-red-300 p-2 text-sm text-red-900"
                      key={`error-${row.rowNumber}`}
                    >
                      Row {row.rowNumber}:{" "}
                      {localizeImportError(row.error, messages)}
                    </li>
                  ))}
              </ul>
            </>
          ) : null}
          {stage === "preview" ? (
            <div className="flex gap-3">
              <button
                className="border-border rounded-md border px-4 py-2"
                type="button"
                onClick={() => setStage("mapping")}
              >
                {messages.adminImportBack}
              </button>
              <button
                className="bg-accent rounded-md px-4 py-2 font-semibold text-white"
                type="button"
                disabled={pending || !preview || preview.fatalErrors.length > 0}
                onClick={commit}
              >
                {messages.adminImportCommit}
              </button>
            </div>
          ) : null}
          {stage === "result" ? (
            <div className="flex flex-wrap gap-3">
              <Link
                className="bg-accent rounded-md px-4 py-2 font-semibold text-white"
                href="/admin"
              >
                {messages.adminImportViewProviders}
              </Link>
              {providerLinks.slice(0, 3).map((provider) => (
                <Link
                  className="border-border rounded-md border px-4 py-2"
                  href={`/admin/providers/${provider.id}`}
                  key={provider.id}
                >
                  {messages.adminImportViewProvider}: {provider.slug}
                </Link>
              ))}
            </div>
          ) : null}
        </section>
      ) : null}
      {fileError && stage !== "mapping" ? (
        <p role="alert">{fileError}</p>
      ) : null}
      <section className="border-border space-y-3 rounded-xl border p-4">
        <h2 className="text-xl font-medium">{messages.adminImportHistory}</h2>
        {!history.length ? (
          <p className="text-muted">{messages.adminImportQualityEmpty}</p>
        ) : (
          <ul className="space-y-2">
            {history.map((record, index) => (
              <li
                className="border-border rounded-md border p-3 text-sm"
                key={`${record.createdAt}-${index}`}
              >
                {record.createdAt} · {record.sourceType} · {record.count} rows ·{" "}
                {messages.adminImportActorRecorded}:{" "}
                {record.actorProfileId ?? "—"} ·{" "}
                {localizeStatus(record.status, messages)}
                <details className="mt-2">
                  <summary className="cursor-pointer underline">
                    {messages.adminImportTechnicalDetails}
                  </summary>
                  <dl className="text-muted mt-2 space-y-1 text-xs">
                    <div>
                      <dt className="inline font-semibold">source_key:</dt>{" "}
                      <dd className="inline">{record.sourceKey}</dd>
                    </div>
                    <div>
                      <dt className="inline font-semibold">source_run_id:</dt>{" "}
                      <dd className="inline">{record.sourceRunId}</dd>
                    </div>
                    <div>
                      <dt className="inline font-semibold">
                        actor_profile_id:
                      </dt>{" "}
                      <dd className="inline">
                        {record.actorProfileId ??
                          messages.adminImportActorRecorded}
                      </dd>
                    </div>
                    <div>
                      <dt className="inline font-semibold">source_url:</dt>{" "}
                      <dd className="inline">{record.sourceUrl ?? "—"}</dd>
                    </div>
                    <div>
                      <dt className="inline font-semibold">
                        source_record_ids:
                      </dt>{" "}
                      <dd className="inline">
                        {record.sourceRecordIds.join(", ") || "—"}
                      </dd>
                    </div>
                  </dl>
                </details>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function localizeStatus(status: string, messages: Record<string, string>) {
  if (status === "pending") return messages.adminImportStatusPending;
  if (status === "duplicate") return messages.adminImportStatusDuplicate;
  if (status === "invalid") return messages.adminImportStatusInvalid;
  if (status === "published") return messages.adminImportStatusPublished;
  return messages.adminImportQualityRemediation;
}

function localizeImportError(error: string, messages: Record<string, string>) {
  if (error === "unknown_mapping") return messages.adminImportUnknownMapping;
  if (error === "ambiguous_mapping")
    return messages.adminImportAmbiguousMapping;
  if (error === "empty_file") return messages.adminImportEmptyFile;
  if (error === "unsupported_encoding")
    return messages.adminImportUnsupportedEncoding;
  if (error === "file_too_large") return messages.adminImportFileTooLarge;
  if (error === "too_many_rows") return messages.adminImportTooManyRows;
  if (error.startsWith("row_") && error.endsWith("_malformed"))
    return messages.adminImportMalformedRow;
  if (error === "invalid_source_url")
    return messages.adminImportSourceUrlInvalid;
  return error;
}
