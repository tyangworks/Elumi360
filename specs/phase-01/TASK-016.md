# Elumi360 — TASK-016 Provider Catalog & Ingestion Foundation

**Task ID:** TASK-016
**Phase:** Phase 00 — Public Alpha
**Status:** READY FOR DEVELOPMENT
**Depends on:** TASK-011 through TASK-015 and all completed foundations
**Hard stop:** TASK-020 remains the final autonomous task; TASK-021 must not start.

## Objective

Establish a durable, quality-controlled Provider catalog and deterministic
external ingestion boundary. Canonical Provider records must have useful,
validated discovery fields; imports must be repeatable, provenance-preserving,
duplicate-safe, reviewable, and unable to publish data implicitly.

## Dependencies and architectural baseline

Preserve the modular monolith, Next.js 16 App Router, strict TypeScript,
Supabase/PostgreSQL migrations, typed SSR clients, Server Components by
default, existing Provider/claim/membership/admin boundaries, database-owned
`admin` role, and verified `auth.getClaims()` identity. Ingestion is a server
module plus narrowly scoped database RPCs; no service-role/admin application
client, crawler vendor, queue, or hosted mutation is introduced.

## Binding decisions

- Canonical catalog data belongs to `public.providers`; raw source payload and
  provenance remain private import data.
- Only normalized, validated records may create or update an inactive
  canonical Provider. Importing never publishes a Provider.
- `(source_key, source_run_id, source_record_id)` is idempotent. Replays return
  the existing record and do not create a second Provider or overwrite a
  reviewed record.
- Duplicate candidates are retained as private records linked to the existing
  Provider; they do not overwrite canonical data.
- Import lifecycle is explicit: pending, duplicate, invalid, or published;
  published is reserved for the existing authorized publication operation.
- Provider fields added here are limited to catalog facts supported by the
  source contract: optional description, category, locality, and website URL.
  No rating, popularity, review, advertising, or future-domain fields are
  invented. Any unresolved product taxonomy decision is recorded as
  `TODO-BUSINESS-RULE`.

## Scope

- Extend canonical Provider catalog fields with database constraints and safe
  public/private selection behavior.
- Extend source-record normalization and the admin-only ingestion boundary for
  catalog fields, provenance, validation errors, deduplication, and replay.
- Add migration, regenerated database types, unit/integration/RLS coverage,
  and focused documentation.

## Out of scope

Programs, Sessions, Occurrences, Locations as a business domain, Inventory,
Registrations, Payments, CRM, Billing, Reviews, Messaging, provider claims,
membership management, role management, search ranking/filter UX, crawler
scheduling, queues, external credentials, admin UI redesign, public directory
redesign, AI/vector search, and TASK-017 through TASK-020.

## Schema, migrations, constraints, functions, triggers

Use a new descriptive Supabase migration only. Do not edit executed migrations
or generated types. Add only catalog columns and import/RPC support proven
necessary by this contract. Preserve database-maintained timestamps, foreign
keys, source/run uniqueness, record uniqueness, raw JSON-object validation,
and inactive-on-import behavior. RPCs must normalize/bound inputs, be
transactional and idempotent, fail closed, use controlled `search_path`, and
never expose raw payloads through public reads.

## Grants and RLS

Public/authenticated clients may read only active Provider catalog fields.
Import tables remain private except for the existing narrow admin operation
read functions. Only authenticated users with the database-owned `admin`
role may invoke ingestion/publication functions. Anonymous users and
non-admin authenticated users must be unable to read or mutate import data or
invoke ingestion. No policy is weakened to make tests pass.

## Modules, routes, actions/APIs

Keep implementation under `src/modules/providers/import`,
`src/modules/providers`, `src/types`, and `supabase/migrations`. Preserve
existing routes and actions; no new business route or public ingestion API is
introduced. Server code validates input and maps failures to safe typed errors.

## Validation, errors, authorization, security checklist

Reject malformed source/run/record IDs, unsupported payload shapes, invalid
URLs, overlong fields, invalid names/slugs, and unsafe catalog values with
structured private validation errors. Never trust client identity; derive
authorization from verified claims and database role checks. Do not log or
return secrets, cookies, tokens, raw payloads, SQL errors, or stack traces.
Do not add `.env` files, service-role clients, hosted mutations, or later
product-domain tables.

## Tests and host validation

Add normalization, validation, dedupe, replay, and safe error tests. Run
`npm run format:check`, `npm run lint`, `npm run typecheck`, `npm test`,
`npm run build`, `npm run db:reset`, `npm run db:lint`, `npm run db:types`,
`npm run test:provider-imports:rls`, `npm run test:providers:rls`, all existing
authorization/claim/membership/admin RLS regressions, credential-free
Playwright, and `git diff --check`. Use the authoritative Windows
Podman/WSL host where available and classify unavailable host results as
UNVERIFIED, never PASS.

## Product-level acceptance criteria

1. A valid fixture import produces exactly one inactive canonical Provider,
   preserves source provenance, and is replay-idempotent.
2. Invalid records remain private with actionable structured errors and create
   no Provider; duplicates remain reviewable and do not overwrite canonical
   data.
3. Canonical catalog fields are trimmed, bounded, deterministic, and contain
   no fabricated quality signals; public reads expose only active records.
4. Admin publication remains the sole transition to public visibility.
5. The import-to-review-to-public journey is demonstrable with safe failure
   states and no private-data leakage.

## Definition of Done

The contract is implemented with migration-first schema work, regenerated
types, tests, documentation, required validation, and accurate evidence. The
worktree remains uncommitted and `pilot.ps1 ready-for-review -Task 16` is
invoked only after implementation and validation. `PROJECT_STATE.md` is not
marked complete during development.

## Documentation and reviewer focus

Update the Provider/import documentation with the canonical field contract,
source provenance, idempotency, duplicate handling, lifecycle, and security
boundaries. Reviewer focus: data quality, import correctness, replay safety,
duplicate handling, inactive/public isolation, grants/RLS, verified identity,
generated types, migration correctness, mobile/bilingual/demo scope not being
pulled forward, clean diff, and absence of TASK-017+ functionality.
