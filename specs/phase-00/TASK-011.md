# Elumi360 — TASK-011 Provider Import Foundation

**Task ID:** TASK-011
**Phase:** Phase 00 — Public Alpha
**Status:** READY FOR DEVELOPMENT
**Depends on:** completed TASK-009 Provider Foundation; completed TASK-010
Provider Membership Foundation; existing Authentication, Profiles, Role, and
Supabase foundations
**Autonomous range:** TASK-011 through TASK-015; TASK-015 is the hard stop and
TASK-016 must never start.

## Objective

Establish a deterministic, controlled path from crawler/source records through
normalization, validation, deduplication, and provenance handling into the
existing Provider domain, producing private reviewable imported-provider state.
Imported Providers remain inactive until a later explicitly authorized
publication operation.

## Dependencies and architectural baseline

Preserve the modular monolith, Next.js 16 App Router, strict TypeScript, Server
Components by default, existing UI/i18n foundations, Provider and Provider
Membership foundations, migration-first Supabase workflow, generated types,
least-privilege grants, RLS, and verified `auth.getClaims()` identity. The
existing `public.platform_role` remains platform-global; only its completed
`admin` role may authorize the controlled import entry point. Do not introduce
a service-role client, crawler runtime, queue, external credential, or ORM.

## Binding decisions

- Source provenance is represented by private `provider_import_batches` and
  `provider_import_records` tables; raw source payloads are never public.
- A batch is identified by `(source_key, source_run_id)` and a source record by
  `(batch_id, source_record_id)`. Repeating the same source record is
  idempotent and cannot create a second Provider.
- The normalized Provider identity is the existing lowercase slug. A valid
  unseen slug creates one `public.providers` row with `status = 'inactive'`
  and links the import record to it. An already existing slug is recorded as a
  `duplicate` linked to the existing Provider; it is never overwritten.
- Normalized name and slug are computed in the server module. Database
  constraints and the ingestion function validate their canonical shape again.
- Records with invalid normalized identity are retained as `invalid` with
  structured validation errors and no Provider row. Import never silently
  drops a source record.
- Import records are reviewable, but no approval, rejection, publication,
  claim, directory, or admin UI workflow is added in TASK-011. TASK-014 owns
  the minimum admin operations workflow.
- The controlled ingestion function is callable only by authenticated users
  who hold the existing database-owned global `admin` platform role. It is a
  narrow import capability, not a new role system or membership authority.
- Imported Providers are inactive by construction, so existing active-only
  public Provider RLS cannot expose unreviewed source data.

## Scope

- A migration adding private import batch/record schema, statuses,
  provenance fields, constraints, RLS, grants, and a database-owned
  admin-authorized idempotent ingestion function.
- A typed server-only Provider import module with deterministic normalization,
  validation errors, and verified-admin authorization.
- Generated database types, unit tests, local RLS/integration validation, and
  documentation for the import boundary and lifecycle.
- Tests covering new records, duplicate source records, duplicate Provider
  slugs, invalid records, inactive imported Providers, non-admin denial, and
  raw payload privacy.

## Out of scope

Crawler/network fetching, scheduled jobs, queues, third-party credentials,
raw source records as public data, public directory UI, Provider detail pages,
claim workflow, claim approval, admin operations UI, publication controls,
Provider membership redesign, Locations, Programs, Sessions, inventory, CRM,
registration, payments, billing, reviews, and TASK-012 through TASK-015
implementation.

## Schema, migrations, constraints, functions, and lifecycle

Create `provider_import_batch_status` with `review` and `completed`, and
`provider_import_record_status` with `pending`, `duplicate`, and `invalid`.
Create private `public.provider_import_batches` with UUID `id`, `source_key`,
`source_run_id`, `status`, and timestamps, unique on `(source_key,
source_run_id)`. Create private `public.provider_import_records` with UUID
`id`, `batch_id` cascade reference, `source_record_id`, optional `source_url`,
`raw_payload jsonb`, optional normalized slug/name/dedupe key, `status`,
`validation_errors jsonb`, optional `provider_id` set-null reference, and
timestamps. Enforce unique `(batch_id, source_record_id)` and nonblank source
identifiers; maintain timestamps with controlled security-definer triggers.

Add `public.ingest_provider_import_record(...) returns uuid` as a narrow
security-definer function with an empty search path. It must require
`public.has_platform_role('admin')`, create or reuse the batch, idempotently
return the existing record for a repeated source key, persist invalid records
without creating Providers, link duplicates without overwriting Providers,
and create new Providers only as inactive rows. The function must validate the
canonical slug/name shape before inserting a Provider. Revoke all table
privileges from `public`, `anon`, and `authenticated`; grant only function
execution to authenticated. Enable RLS on both tables with no public data
policies. Revoke trigger and ingestion function privileges except the
explicit authenticated execute grant.

Regenerate `src/types/database.types.ts`; never hand-edit generated types.

## Modules, routes, actions, and APIs

Import code belongs under `src/modules/providers/import`. Add a pure
normalizer that accepts a source record and returns normalized fields plus
structured errors. Add a server-only `ingestProviderImportRecord` helper that
requires the verified current admin platform role and invokes the typed RPC.
It must not accept a profile ID, use a service-role client, expose raw payloads,
or create a browser API route, page, Server Action, crawler, or scheduling
workflow. No route or UI is required for this foundation task.

## Validation, authorization, and error handling

Invalid caller identity or non-admin role fails closed with the existing
authorization errors. Invalid source identity is stored as reviewable record
state rather than thrown away. Database/RPC failures become a safe
`authorization_lookup_failed` or `provider_import_failed` AppError without
logging raw payloads. Provider slug uniqueness and inactive lifecycle are
database-authoritative.

## Tests and authoritative host validation

Add unit tests for normalization, canonical slug/name validation, structured
invalid errors, idempotent input shape, and server authorization/RPC mapping.
Add a local RLS/integration script that creates two local Auth users, grants
the first the existing admin role only through temporary local SQL, and proves:
admin ingestion succeeds; repeated source records are idempotent; duplicate
Provider slugs are linked without overwrite; invalid records are retained;
new Providers are inactive and absent from anonymous active-only reads;
non-admin and anonymous ingestion are denied; raw payload/table reads are
private; and no Provider or import rows are publicly mutable. Run the existing
Provider, membership, profile, and authorization RLS regressions as well.

Run local Supabase start/status as supported, `npm run db:reset`, `npm run
db:lint`, `npm run db:types`, formatting, lint, typecheck, unit tests, build,
credential-free Playwright E2E, and `git diff --check`. Results must be
reported as repository-verified or host-verified; do not mutate hosted
Supabase.

## Security checklist

- Raw payloads and import provenance have no anon/authenticated table grants.
- Only verified authenticated admins can invoke ingestion.
- No client-provided identity, platform-role assignment, Provider membership,
  Auth metadata, JWT claim, service-role key, or secret is trusted or changed.
- Duplicate source records and slugs cannot overwrite existing Provider data.
- Imported Providers are inactive until later publication.
- Invalid source records remain private and reviewable with structured errors.
- Security-definer functions use an empty search path and explicit privileges.
- No crawler network access, external credential, public raw source data, or
  later-task UI is introduced.

## Acceptance Criteria

1. Private batch/record provenance schema exists with deterministic source
   identity, statuses, constraints, timestamps, generated types, and RLS.
2. Controlled admin-only ingestion normalizes and validates records,
   idempotently deduplicates source records, links duplicate Providers, and
   creates only inactive new Providers.
3. Invalid records are retained for review and raw payloads are never public.
4. Non-admin and anonymous callers cannot invoke ingestion or read/mutate
   import tables.
5. Unit tests, dedicated local integration/RLS validation, prior-task
   regressions, documentation, and all repository gates pass.

## Definition of Done

The migration, generated types, import module, tests, documentation, and this
spec are uncommitted and ready for independent review. No public directory,
claim, publication, crawler, admin UI, or TASK-016 work is included.

## Developer rules

Use existing dependencies and authorization conventions, preserve strict
typing, never hand-edit generated types, do not weaken database boundaries to
make tests pass, do not fabricate source data outside local fixtures, and
record any unresolved business rule as `TODO-BUSINESS-RULE`.

## Independent Reviewer focus

Check provenance privacy, verified-admin authorization, function privileges,
RLS/grants, idempotency, duplicate handling, invalid-record retention,
inactive imported Providers, source normalization determinism, generated type
fidelity, absence of public raw data and later-task functionality, and complete
host validation evidence.
