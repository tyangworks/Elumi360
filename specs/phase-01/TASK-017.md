# Elumi360 — TASK-017 Provider Search & Discovery

**Task ID:** TASK-017
**Phase:** Phase 00 — Public Alpha
**Status:** READY FOR DEVELOPMENT
**Depends on:** TASK-016, TASK-012, and completed Provider/database foundations
**Hard stop:** TASK-020 remains the final autonomous task; TASK-021 must not start.

## Objective

Make canonical active Provider data practically searchable and discoverable
with understandable relevance, canonical category/locality filtering, stable
sorting, and bounded pagination. Results must remain deterministic across
requests and must never use fabricated engagement or quality signals.

## Dependencies and architectural baseline

Preserve the modular monolith, Next.js 16 App Router, strict TypeScript,
Supabase/PostgreSQL migrations, typed SSR clients, Server Components by
default, active-only public Provider RLS, and the existing import/provenance,
claim, membership, and admin boundaries. Search computation belongs in the
Provider module/database boundary; no service-role client, search vendor, AI,
vector index, or hosted mutation is introduced.

## Binding decisions

- Search operates only on canonical active Provider fields: name, slug,
  category, locality, description, and justified field completeness.
- Ranking is explicit and reviewable: exact/strong name match > category match
  > locality match > description match > completeness > deterministic
  > name/slug/id tie-breakers.
- Empty search returns the complete active catalog in deterministic catalog
  order. Category and locality filters are case-insensitive canonical-value
  filters and are ignored when absent.
- Search terms and filters are trimmed, bounded, wildcard-safe, and never
  interpreted as raw SQL/PostgREST expressions.
- Pagination is one-based, bounded, stable, and uses a page-size-plus-one
  strategy to determine `hasNextPage`; no offset or result order may drift
  between equal requests.
- No rating, popularity, review, click-through, advertising, recency, or
  invented quality signal is used. No taxonomy or synonym expansion is
  guessed; unresolved product taxonomy remains `TODO-BUSINESS-RULE`.

## Scope

- Add a public, RLS-respecting Provider search function for keyword search,
  category/locality filters, explicit relevance ranking, stable sorting, and
  bounded pagination.
- Extend the typed Provider server boundary and safe route query parsing for
  the owned search/filter parameters.
- Add realistic relevance, filter, wildcard-safety, pagination, tie-breaker,
  unit/integration, and public-privacy regression tests.
- Document the ranking and query contract for later UX work.

## Out of scope

Programs, Sessions, Occurrences, Locations as a business domain, Inventory,
Registrations, Payments, CRM, Billing, Reviews, Messaging, provider claims,
membership management, role management, admin search operations, visual
redesign, bilingual product copy expansion, mobile redesign, AI/vector/full
text search infrastructure, external search services, analytics, popularity
signals, and TASK-018 through TASK-020.

## Schema, migrations, constraints, functions, and triggers

Use a new descriptive Supabase migration for the search function only; do not
edit executed migrations or generated database types. The function must be
`SECURITY INVOKER`, use a controlled search path, apply active-only RLS, bound
page/page-size values, escape wildcard characters, and return only the
canonical Provider fields plus a bounded relevance/has-next result contract.
No trigger or new business table is needed. Regenerate database types through
`npm run db:types` after local reset.

## Grants and RLS

Grant execute on the narrowly typed search function to `anon` and
`authenticated`; do not grant import/private-table access. The function must
not bypass Provider RLS or expose inactive Providers, import provenance, raw
payloads, claims, memberships, or admin data. Direct table reads and search
results must agree on active-only visibility.

## Modules, routes, Server Actions/APIs

Keep the implementation in `src/modules/providers`, `src/app/providers`,
`src/types`, and `supabase/migrations`. Extend `/providers` query handling for
`q`, `category`, `locality`, and bounded `page`; preserve `/providers/[slug]`
and all existing auth/claim/admin routes. No Server Action or public mutation
API is introduced; search is a typed server read boundary.

## Validation, error handling, and authorization

Malformed or repeated query parameters normalize to safe defaults. Database
errors return the existing safe error result without SQL, private data, or
stack traces. Search never accepts client identity or role input; anonymous
and authenticated reads rely on database RLS. Wildcards, punctuation, empty
queries, oversized values, invalid page numbers, and unavailable Providers
must be safe and deterministic.

## Tests and host validation

Add tests proving exact/strong-name precedence over category/locality/
description, completeness and deterministic tie-breakers, category/locality
filters, wildcard safety, stable pagination, empty search, malformed input,
database failure, and inactive-provider privacy. Run format, lint, typecheck,
full Vitest, build, local migration reset, db lint, regenerated types, all
Provider/authorization/membership/claim/admin RLS regressions, credential-free
and production Playwright, and `git diff --check`. Host-only results must be
classified accurately and hosted Supabase must not be mutated.

## E2E and product-level acceptance criteria

1. A user can search canonical active Providers by meaningful name/category/
   locality/description terms and receives relevant results in the documented
   order; an exact name match outranks weaker field matches.
2. Category and locality filters return only matching canonical values, while
   missing/invalid filters fail safely without broadening private visibility.
3. Repeated searches and adjacent pages produce stable, duplicate-free order
   with correct next/previous behavior and no result leakage across pages.
4. Wildcards, punctuation, empty terms, oversized input, and database errors
   produce safe results or localized existing error states without crashes.
5. Anonymous public search cannot reveal inactive Providers, imports,
   provenance, claims, memberships, or administrative data.
6. The public journey remains usable at existing desktop/mobile route sizes;
   TASK-018 owns the visual/bilingual redesign, so TASK-017 introduces no
   unapproved UX expansion.

## Documentation and security checklist

Update Provider documentation with searchable fields, ranking, filters,
pagination, safe query bounds, and explicit non-signals. Confirm:

- [ ] no service-role/admin application client or new secret;
- [ ] active-only RLS remains authoritative;
- [ ] no raw SQL/PostgREST injection through user query values;
- [ ] no private import/claim/membership/admin data in search responses;
- [ ] no client-provided identity or role is trusted;
- [ ] generated types are regenerated, never hand-edited;
- [ ] no later product domain, visual/bilingual redesign, or TASK-018+ work.

## Definition of Done

The migration, typed search boundary, query validation, realistic relevance
tests, RLS/privacy regressions, documentation, and required validation are
complete; current-task work remains uncommitted; and
`pilot.ps1 ready-for-review -Task 17` is invoked and verified. Do not update
`PROJECT_STATE.md`, commit, tag, close the task, or start TASK-018.

## Reviewer focus

Check ranking explainability and data quality, exact-name precedence,
category/locality correctness, stable pagination/tie-breakers, wildcard
safety, active-only RLS/privacy, function grants/security-invoker behavior,
generated types, realistic search tests, clean task scope, mobile/demo
non-expansion, and absence of TASK-018+ functionality.
