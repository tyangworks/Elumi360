# TASK-024 Validation Evidence

Developer evidence for the Provider Import / Export Workbench. This does not
authorize closure; only Independent Reviewer approval may do so.

- REPOSITORY-VERIFIED: bounded UTF-8 CSV parsing, quoted-field handling,
  formula-injection neutralization, mapping rejection, duplicate reporting,
  preview-first server actions, existing ingestion-RPC commit, and explicit
  allowlisted CSV export are implemented.
- REPOSITORY-VERIFIED: format, lint, typecheck, production build, and 49-file
  unit suite (175 tests) pass after the oversized CSV hotfix.
- REPOSITORY-VERIFIED: credential-free public E2E remains green with 14 tests.
- HOST-VERIFIED: local migration reset, database lint, generated types, and
  Provider, Provider-import, and Admin-operations RLS regressions pass.
- HOST-VERIFIED: migration `20260902000000_task024_import_quality_views.sql`
  resets cleanly and exposes admin-only all-status import quality projections.
- HOST-VERIFIED: migrations `20260904000000_task024_authoritative_import_result.sql`
  and `20260905000000_task024_export_source_url.sql` reset cleanly; the import
  RPC returns inserted/existing/status/error outcomes from the database
  operation itself and the admin provenance projection preserves source URLs.
- HOST-VERIFIED: authenticated local admin E2E covers preview and explicit
  commit/duplicate-safe reporting of a CSV row in addition to the preserved
  TASK-023 journeys; the targeted admin journey passed after the quality view
  changes.
- REPOSITORY-VERIFIED: retry accounting uses the authoritative import RPC
  outcome, same-identity retries are transaction-locked for authoritative
  inserted/existing classification, mixed valid/duplicate/invalid previews
  commit eligible rows independently, and operational export headers are
  accepted by the importer without exposing private data.
- REPOSITORY-VERIFIED: the regression matrix covers clean import, export to
  preview/import contract, mixed partial commit, concurrent retry, operational
  metadata, and authorization boundaries.
- REPOSITORY-VERIFIED: CSV exactly-at-limit input is accepted, while the first
  row beyond the 1,000-row supported limit is rejected as a fatal actionable
  error before any ingestion call.

The workbench reuses `normalizeProviderImportRecord` and
`ingestProviderImportRecord`; preview does not mutate the database. Fatal file
errors stop a commit, while row-level malformed, invalid, and duplicate
findings remain visible and eligible for explicit partial processing. Export
uses an explicit Provider projection including canonical image fields, safe
source/run/record metadata, and preserved `source_url`; it excludes Auth,
claimant, raw import, secret, and unrelated private data. No later product
domain was introduced.
