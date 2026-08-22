# TASK-024 — Provider Import / Export Workbench & Data Quality

Status: NOT STARTED. Depends on approved TASK-022 and TASK-023.

## Objective and binding decisions

Make existing TASK-016 ingestion operational through the Admin Console and
provide an Admin-only Provider export. Do not create a parallel ingestion
backend. Import is preview-first: file/template, parse, map, normalize,
validate, duplicate/data-quality report, then explicit commit. Existing
source/run/record identity remains idempotent; reviewed data is never silently
overwritten. Partial failure is explicit and retry-safe.

## Scope

Provide CSV/file import, template, bounded upload, preview, field mapping,
normalization, required/missing-field and invalid-row reporting, duplicate
detection, provenance/source handling, actionable errors, commit summary,
safe retry, and incomplete/invalid/duplicate/suspicious data-quality views.

Provide server-generated UTF-8 CSV export for the current filtered result set
and all authorized catalog records, with stable columns/order, safe filenames,
and practical import round-trip compatibility. Applicable fields include
Provider ID, names, slug, descriptions, categories, city/region/service area,
public address/phone/email, website/social links, publication/claim state,
source metadata, and timestamps.

## Explicit exclusions

Never export Auth credentials/users/passwords/tokens, private claimant data or
evidence, secrets, service-role values, or unrelated PII. Do not add crawler,
queue/provider models, bulk destructive mutation, or Location/Program/Session/
Occurrence/Inventory/Registration/Payments/CRM/Billing/Reviews/Messaging.

## Architectural/schema/security baseline

Extend `src/modules/providers/import`, `src/modules/admin`, and TASK-023
actions/RPCs. Use migrations only for justified job/result metadata; preserve
provenance, validation, raw-payload privacy, unique keys, RLS, grants, and
database authorization. Export uses an explicit allowlist and stable ordering,
never `select *`; server-side generation is required when volume warrants it.
Regenerate types after reset; never edit them manually.

## Validation and UX

Reject unsupported encodings/extensions, oversized/malformed files, unknown
mappings, unsafe CSV formula-leading values, invalid contacts, missing identity,
duplicates, and source collisions with row-level actionable messages. Show
preview and committed/skipped/failed totals, retry guidance, and no raw errors.
EN/ZH copy, mobile, keyboard, loading/empty/permission/failure states are
required.

## Tests, host validation, E2E, docs, security

Test parsing/encoding/CSV escaping/mapping/normalization/validation,
idempotency, duplicates, partial failures, retry, deterministic ordering,
filter parity, export privacy, filenames, and formula injection. Run full
repository, migration, RLS, and host gates with truthful labels. E2E covers
template, preview, mapping, commit, failure/retry, quality views, filtered/
all export, mobile, and bilingual feedback. Update import/admin/testing/
readiness docs and record business decisions explicitly.

## Acceptance Criteria

1. Admins can preview, correct, commit, inspect, retry, and explain imports
   through the existing ingestion boundary.
2. Duplicate/idempotent behavior is deterministic and reviewed data is safe.
3. Filtered/all exports are UTF-8, allowlisted, stable, safe, and re-importable.
4. Data-quality views identify incomplete/suspicious records with remediation.

## Definition of Done

Gates and docs pass; Reviewer `APPROVE` is recorded before closure and TASK-025.

## Developer instructions

Prefer existing RPCs/actions and explicit projections. Do not edit migrations
or generated types; run reset/lint/types after schema changes.

## Independent Reviewer focus

Review idempotency, partial-failure semantics, privacy, CSV safety, export
completeness/order, authorization, retry behavior, and absence of parallel
ingestion.
