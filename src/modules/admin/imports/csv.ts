import { normalizeProviderImportRecord } from "@/modules/providers/import/normalize";
import type { ProviderImportSourceRecord } from "@/modules/providers/import/types";
import type { ProviderCsvMapping } from "./mapping";

export const IMPORT_MAX_BYTES = 1_000_000;
export const IMPORT_MAX_ROWS = 1_000;
export const IMPORT_HEADERS = [
  "contract_version",
  "source_record_id",
  "source_url",
  "slug",
  "name",
  "name_zh",
  "alternate_name",
  "description",
  "description_zh",
  "category",
  "category_zh",
  "locality",
  "region",
  "service_area",
  "public_address",
  "public_phone",
  "public_email",
  "website_url",
  "activity_types",
  "audience_age_min",
  "audience_age_max",
  "social_links",
  "logo_url",
  "cover_image_url",
  "locations",
  "id",
  "status",
  "created_at",
  "updated_at",
  "source_key",
  "source_run_id",
] as const;

export type ImportPreviewRow = Readonly<{
  rowNumber: number;
  source: ProviderImportSourceRecord;
  normalized: ReturnType<typeof normalizeProviderImportRecord>;
}>;

export type ImportPreview = Readonly<{
  headers: readonly string[];
  rows: readonly ImportPreviewRow[];
  errors: readonly string[];
  fatalErrors: readonly string[];
  rowErrors: readonly { rowNumber: number; error: string }[];
}>;

function previewFailure(
  errors: readonly string[],
  headers: readonly string[] = [],
): ImportPreview {
  return {
    headers,
    rows: [],
    errors,
    fatalErrors: errors,
    rowErrors: [],
  };
}

function parseLine(line: string): string[] | null {
  const cells: string[] = [];
  let value = "";
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (char === '"') {
      if (quoted && line[i + 1] === '"') {
        value += '"';
        i += 1;
      } else quoted = !quoted;
    } else if (char === "," && !quoted) {
      cells.push(value);
      value = "";
    } else value += char;
  }
  if (quoted) return null;
  cells.push(value);
  return cells;
}

function formulaSafe(value: string): string {
  return /^[=+\-@]/u.test(value) ? `'${value}` : value;
}

export function parseProviderCsv(
  input: string,
  mapping: ProviderCsvMapping = {},
): ImportPreview {
  if (new TextEncoder().encode(input).byteLength > IMPORT_MAX_BYTES)
    return previewFailure(["file_too_large"]);
  if (input.includes("\uFFFD")) return previewFailure(["unsupported_encoding"]);
  const lines = input
    .replace(/^\uFEFF/u, "")
    .split(/\r?\n/u)
    .filter(Boolean);
  if (!lines.length) return previewFailure(["empty_file"]);
  const headerCells = parseLine(lines[0]);
  if (!headerCells)
    return previewFailure(["unknown_mapping"], headerCells ?? []);
  const headers = headerCells.map((item) => item.trim());
  const resolvedHeaders = headers.map((header) =>
    Object.prototype.hasOwnProperty.call(mapping, header)
      ? mapping[header]
      : header,
  );
  const unknownHeaders = resolvedHeaders.filter(
    (header) => header !== null && !IMPORT_HEADERS.includes(header as never),
  );
  if (unknownHeaders.length)
    return previewFailure(["unknown_mapping"], headers);
  const mappedFields = resolvedHeaders.filter(
    (header): header is string => header !== null,
  );
  if (new Set(mappedFields).size !== mappedFields.length)
    return previewFailure(["ambiguous_mapping"], headers);
  const rows: ImportPreviewRow[] = [];
  const errors: string[] = [];
  const rowErrors: { rowNumber: number; error: string }[] = [];
  if (lines.length - 1 > IMPORT_MAX_ROWS)
    return previewFailure(["too_many_rows"], headers);
  for (const [index, line] of lines.slice(1, IMPORT_MAX_ROWS + 1).entries()) {
    const cells = parseLine(line);
    if (!cells || cells.length !== headers.length) {
      const error = `row_${index + 2}_malformed`;
      errors.push(error);
      rowErrors.push({ rowNumber: index + 2, error });
      continue;
    }
    const raw = Object.fromEntries(
      resolvedHeaders.flatMap((header, cell) =>
        header === null
          ? []
          : [[header, formulaSafe(cells[cell]?.trim() ?? "")]],
      ),
    );
    const source: ProviderImportSourceRecord = {
      sourceRecordId: raw.source_record_id || undefined,
      sourceUrl: raw.source_url,
      contractVersion: raw.contract_version,
      slug: raw.slug,
      name: raw.name,
      nameZh: raw.name_zh,
      alternateName: raw.alternate_name,
      description: raw.description,
      descriptionZh: raw.description_zh,
      category: raw.category,
      categoryZh: raw.category_zh,
      locality: raw.locality,
      region: raw.region,
      serviceArea: raw.service_area,
      publicAddress: raw.public_address,
      publicPhone: raw.public_phone,
      publicEmail: raw.public_email,
      websiteUrl: raw.website_url,
      activityTypes: raw.activity_types
        ? raw.activity_types.split("|")
        : undefined,
      audienceAgeMin: raw.audience_age_min
        ? Number(raw.audience_age_min)
        : undefined,
      audienceAgeMax: raw.audience_age_max
        ? Number(raw.audience_age_max)
        : undefined,
      socialLinks: raw.social_links ? safeJson(raw.social_links) : undefined,
      logoUrl: raw.logo_url,
      coverImageUrl: raw.cover_image_url,
      locations: raw.locations ? safeJson(raw.locations) : undefined,
      rawPayload: raw,
    };
    const normalized = normalizeProviderImportRecord(source);
    rows.push({ rowNumber: index + 2, source, normalized });
  }
  const seen = new Set<string>();
  for (const row of rows) {
    const key = row.normalized.dedupeKey ?? row.normalized.sourceRecordId;
    if (key && seen.has(key)) errors.push(`row_${row.rowNumber}_duplicate`);
    if (key) seen.add(key);
  }
  return {
    headers,
    rows,
    errors,
    fatalErrors: [],
    rowErrors,
  };
}

function safeJson(value: string): unknown {
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
}

export function csvCell(value: unknown): string {
  const text = value == null ? "" : String(value);
  const safe = /^[=+\-@]/u.test(text) ? `'${text}` : text;
  return /[",\r\n]/u.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}
