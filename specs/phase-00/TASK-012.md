# Elumi360 — TASK-012 Public Provider Directory

**Task ID:** TASK-012
**Phase:** Phase 00 — Public Alpha
**Status:** READY FOR DEVELOPMENT
**Depends on:** TASK-011 Provider Import Foundation; TASK-009 Provider
Foundation; completed UI and i18n foundations
**Autonomous range:** TASK-011 through TASK-015; TASK-015 is the hard stop.

## Objective

Expose a public, read-only Provider directory with deterministic search and
basic filtering, plus a Provider detail page for publishable Provider records.
Only database-visible active Providers are directory data; raw or unreviewed
import records remain private.

## Dependencies and architectural baseline

Preserve the modular monolith, Next.js 16 App Router, strict TypeScript,
Server Components by default, shared UI and i18n foundations, Provider and
import boundaries, Supabase SSR clients, migration-first schema workflow,
generated types, least-privilege grants, and active-only Provider RLS. No
service-role client, ORM, crawler, queue, or new credential is introduced.

## Binding decisions

- Directory reads use `public.providers` through the existing public grants and
  RLS; no import table or raw payload is queried by public code.
- Only `status = 'active'` Providers are discoverable. Inactive imported
  Providers are not listed and their detail URLs resolve to not-found.
- Directory search is case-insensitive substring matching against the
  database-owned Provider name and slug, with a bounded query length. Empty
  search returns the active directory set.
- Filtering is limited to Provider lifecycle visibility already owned by the
  Provider foundation; no location, category, program, session, or ranking
  rules are invented.
- Results are deterministically ordered by normalized name, then slug, and are
  bounded by a fixed server-side page size. Pagination is offset-based for
  this alpha directory and invalid values fail closed to safe defaults.
- Provider detail uses the existing canonical lowercase slug parser and returns
  only public Provider fields.
- Directory and detail are public pages; authentication, membership, claims,
  publication controls, and administration remain later-task concerns.

## Scope

- Typed public directory query helpers under `src/modules/providers` with
  bounded search, pagination, deterministic ordering, and safe error results.
- Public directory route at `/providers` and Provider detail route at
  `/providers/[slug]`, using existing shell, accessible UI primitives, and
  localized copy/metadata.
- Loading, empty, invalid-search, database-error, and not-found states.
- Unit tests for query parsing, ordering/pagination parameters, server query
  mapping, and safe failure behavior; route/component tests where practical.
- Credential-free Playwright coverage for directory navigation, search, detail,
  and unavailable/inactive behavior, plus regression coverage for existing
  public/authenticated routes.
- Documentation describing public Provider visibility and directory boundary.

## Explicit out of scope

Provider publication or approval, import review, claim submission or approval,
admin operations, membership redesign or management, Provider mutations,
Locations, Programs, Sessions, inventory, CRM, registration, payments,
billing, reviews, ranking/recommendation, external search, crawler behavior,
raw source data, and TASK-013 through TASK-015 implementation. Do not create
TASK-016 or modify later-task behavior.

## Database/schema/migrations

No schema change is required. Reuse `public.providers`, its generated types,
active-only RLS policy, and existing least-privilege anonymous/authenticated
SELECT grants. Do not add a public view, denormalized search table, seed data,
or migration unless a validation failure proves an existing foundation
contract is insufficient; such a conflict must be recorded rather than solved
by weakening security.

## Modules, pages, routes, and APIs

Provider directory read code belongs under `src/modules/providers` and must
remain server-only where it accesses Supabase. The UI routes are `/providers`
and `/providers/[slug]`; no browser API route, Server Action, mutation, or
admin endpoint is added. Query input must not include owner, profile, role,
membership, or import identifiers.

## Validation, error handling, and authorization

Public queries rely on database RLS as the authority and select only `id`,
`slug`, `name`, `status`, `created_at`, and `updated_at` as needed. Search
input is trimmed, bounded, and safely escaped for PostgREST filter syntax;
page and page size are bounded. Invalid input uses safe defaults. Database
errors return a safe directory error state without logging private details.
Inactive and nonexistent slugs produce the standard not-found response.

## Tests and authoritative host validation

Run `npm run supabase:start`, `npm run supabase:status`, `npm run db:reset`,
`npm run db:lint`, `npm run db:types`, `npm run format:check`, `npm run lint`,
`npm run typecheck`, `npm test`, `npm run build`, `npm run test:e2e:ci`, and
`git diff --check` where supported. Run Provider, Provider Membership,
Provider Import, Profile, and Authorization RLS regressions when the local
host is available. Results must be labeled REPOSITORY-VERIFIED,
HOST-VERIFIED, or UNVERIFIED; never expose secrets or mutate hosted Supabase.

## Security checklist

- Public code reads only `providers` through the existing SSR client.
- Active-only visibility remains database-enforced; inactive imports cannot
  leak through search or detail.
- No raw payload, import provenance, profile, membership, or Auth data is
  selected or rendered.
- No client identity is trusted and no service-role/admin client is introduced.
- Search and pagination are bounded and do not permit arbitrary query input.
- Errors and not-found responses do not disclose database details.
- No Provider mutation, publication, claim, admin, or later-domain workflow is
  introduced.

## Acceptance Criteria

1. `/providers` renders active Providers with deterministic ordering and safe
   bounded search/pagination.
2. `/providers/[slug]` renders an active Provider detail and returns not-found
   for invalid, missing, or inactive Providers.
3. Raw/import/private data is never public, and existing RLS/grants remain
   authoritative for anonymous and authenticated reads.
4. Loading, empty, error, and invalid-input states are accessible and
   localized through existing conventions.
5. Unit, E2E, repository gates, generated-type checks, and relevant local RLS
   regressions pass with evidence recorded for review.

## Definition of Done

The TASK-012 specification, directory module, routes, tests, documentation,
and validation evidence are uncommitted and ready for Independent Reviewer
review. No TASK-013 or later functionality is implemented.

## Developer rules

Use existing dependencies and conventions, preserve strict typing, do not hand
edit generated types, do not weaken RLS or invent business rules, and record
any unresolved business decision as `TODO-BUSINESS-RULE`.

## Independent Reviewer focus

Check active-only database visibility, private import separation, bounded and
deterministic search, safe slug detail behavior, accessibility/i18n states,
generated type fidelity, no mutation or claim/admin leakage, and complete
repository/host validation evidence.
