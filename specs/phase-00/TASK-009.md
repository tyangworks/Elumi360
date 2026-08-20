# Elumi360 — TASK-009 Provider Foundation

**Task ID:** TASK-009
**Phase:** Phase 00 — Engineering Foundation
**Status:** READY FOR DEVELOPMENT
**Depends on:** TASK-006 — Role Framework; TASK-008 — Internationalization Foundation
**Pilot range:** TASK-007 through TASK-010; TASK-011 must not start.

## Objective

Introduce Provider as the first canonical business entity while keeping
Provider existence independent of a logged-in owner, so future prebuilt public
provider pages can exist before a claim or membership workflow.

## Dependencies and architectural baseline

Preserve the modular monolith, Next.js App Router, strict TypeScript, Server
Components by default, TASK-007 shared UI, TASK-008 locale conventions,
Supabase SSR clients, migration-first schema workflow, generated database
types, RLS, least-privilege grants, and verified `auth.getClaims()` identity
boundaries. No service-role/admin client or ORM is introduced.

## Binding decisions

- The canonical table is `public.providers`; Provider does not reference
  `profiles` and has no owner/member column.
- Foundation identity is UUID `id` with a database-generated UUID, unique
  normalized lowercase `slug`, and required `name`.
- Lifecycle is represented by `provider_status` with exactly `active` and
  `inactive`; new rows default to `active`.
- Public visibility is lifecycle-based for this foundation: anonymous and
  authenticated callers may read active provider rows only. Inactive rows are
  not publicly readable. No private/provider-member read path is added yet.
- The database is authoritative for uniqueness, normalization, lifecycle
  values, length, and timestamps. No seed providers or production data are
  created.
- Normal application clients have no Provider insert/update/delete grants or
  policies. Provisioning belongs to a later explicitly scoped workflow.

## Scope

- Provider migration with UUID identity, slug/name/lifecycle constraints,
  timestamps, RLS, grants, and generated types.
- Server module boundary under `src/modules/providers`.
- Basic public read behavior by validated slug, returning only active rows and
  a safe domain result without exposing database errors.
- Provider foundation documentation, unit tests, local RLS/integration test,
  and generated database types.
- No user-facing Provider business page is required; existing shell/locale
  conventions remain available to the later Provider UI task.

## Out of scope

Provider ownership, memberships, staff, claim workflow, invitations, Locations,
Programs, Sessions, inventory, CRM, Family/Parent entities, marketplace
search, registration, payments, reviews, admin management UI/API, provider
onboarding, provider-managed translations, and production/hosted mutation.

## Schema, migrations, RLS, and grants

Create one new descriptive Supabase migration for `provider_status` and
`public.providers`. Use UUID, `timestamptz`, explicit constraints, RLS, and
least-privilege grants. Revoke table privileges from `public`, then grant only
`SELECT` to `anon` and `authenticated`. Add one SELECT policy for both roles
whose `using` expression permits only `status = 'active'`. Add no write
policies. Regenerate `src/types/database.types.ts`; never edit it manually.

## Modules, routes, actions, and APIs

Provider code belongs in `src/modules/providers`. Add a typed server read
function such as `getPublicProviderBySlug(slug)` using the existing server
Supabase client and validating/normalizing the slug before querying. Do not
add a public API route, management action, or new Provider page in this task.

## Validation and tests

Run `npm run supabase:start`, `npm run supabase:status`, `npm run db:reset`,
`npm run db:lint`, `npm run db:types`, `npm run format:check`, `npm run lint`,
`npm run typecheck`, `npm test`, `npm run build`, `npm run test:e2e:ci`, and
`git diff --check` where the local host supports them. Add unit tests for slug
validation/read behavior and migration-derived type usage. Add a local RLS
test proving active rows are public-readable, inactive rows are hidden, and
anonymous/authenticated clients cannot mutate. Do not mutate hosted Supabase.

## Authorization and security checklist

Provider public visibility is enforced by database grants and RLS, not by a
client filter alone. The read module must not accept an owner/profile ID or
trust browser identity. Normalize and validate slug input, fail closed on
database errors, avoid logging provider/private database details, preserve
existing secret boundaries, and do not add role authority or membership facts
to platform roles or profiles.

## Acceptance Criteria

1. `public.providers` exists with canonical UUID identity, unique normalized
   slug, required name, active/inactive lifecycle, and timestamps.
2. Provider has no owner/membership coupling and no premature business tables.
3. Public active-row SELECT access is correct for anon/authenticated roles;
   inactive rows and all writes are denied.
4. Typed server read behavior exists under the Provider module boundary and
   fails safely.
5. Generated types, documentation, unit tests, RLS validation, and repository
   quality gates pass.

## Definition of Done

The migration, generated types, server module, tests, documentation, and this
spec are uncommitted and review-ready. No hosted mutation, seed data, later
membership functionality, or unrelated refactor is included.

## Developer rules

Use existing dependencies and Supabase conventions, preserve strict typing,
never hand-edit generated types, do not invent Provider business rules beyond
this spec, and record any unresolved business decision as `TODO-BUSINESS-RULE`.

## Reviewer focus

Check owner independence, schema constraints, active-only public visibility,
RLS/grant separation, generated type fidelity, safe read behavior, absence of
TASK-010 membership leakage, and complete local validation evidence.
