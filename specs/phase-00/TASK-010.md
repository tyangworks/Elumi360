# Elumi360 — TASK-010 Provider Membership Foundation

**Task ID:** TASK-010
**Phase:** Phase 00 — Engineering Foundation
**Status:** READY FOR DEVELOPMENT
**Depends on:** TASK-009 — Provider Foundation; TASK-006 — Role Framework
**Pilot range:** TASK-007 through TASK-010; TASK-011 must not start.

## Objective

Connect authenticated application profiles to Providers through a private,
domain-scoped membership model. Provider ownership and staff access are
membership facts and must never be represented by `public.platform_role`.

## Dependencies and architectural baseline

Preserve the modular monolith, Next.js App Router, strict TypeScript, Server
Components by default, TASK-007 shared UI, TASK-008 locale conventions,
TASK-009 Provider identity and lifecycle, Supabase SSR clients, migration-first
schema workflow, generated database types, RLS, least-privilege grants, and
verified `auth.getClaims()` identity boundaries. No service-role/admin client,
ORM, role-management framework, or new credential is introduced.

## Binding decisions

- The canonical membership table is `public.provider_memberships`.
- Membership identity is the composite `(provider_id, profile_id)` and both
  foreign keys cascade on deletion of their owning Provider or Profile.
- Membership roles are exactly `owner` and `staff`; they are Provider-scoped
  classifications, not platform roles or profile attributes.
- Membership lifecycle is exactly `active` and `inactive`, defaulting to
  `active`. The owner may see their own inactive membership for lifecycle-aware
  server decisions; inactive membership does not grant access.
- At most one active owner is permitted per Provider through a partial unique
  index on `(provider_id)` for active owner rows. Multiple inactive historical
  owners are permitted.
- Membership rows are private. Authenticated users may select only rows whose
  `profile_id` matches verified `auth.uid()`; anonymous users have no table
  grant. There is no cross-member directory read.
- Normal application clients have no membership insert, update, or delete
  grants or policies. No self-assignment or staff-management workflow is
  invented; provisioning belongs to a later explicitly scoped workflow.
- Membership authorization helpers derive profile identity from verified
  `auth.getClaims()` and accept only a validated Provider UUID and optional
  domain role. They fail closed and do not consult `public.platform_role`.

## Scope

- One descriptive Supabase migration for membership enums, table, constraints,
  lifecycle trigger, partial owner uniqueness, RLS, and grants.
- Regenerated database types and a typed Provider membership module under
  `src/modules/providers`.
- Server helpers for reading the current user's membership and requiring or
  checking Provider-scoped membership/role access.
- Unit tests for parsing and server authorization behavior.
- Local RLS/integration validation proving private row isolation, denied writes,
  owner uniqueness, foreign-key integrity, and lifecycle behavior.
- Documentation of membership boundaries and authorization semantics.

## Out of scope

Provider claim flow, invitations, membership creation or management UI/API,
role-management UI, Locations, Programs, Sessions, inventory, CRM,
registration, payments, billing, reviews, admin dashboard, platform-role
changes, profile schema changes, public membership directory, and hosted or
production mutation.

## Schema, migrations, RLS, and grants

Create `provider_membership_role` with `owner` and `staff`, and
`provider_membership_status` with `active` and `inactive`. Create
`public.provider_memberships` with `provider_id`, `profile_id`, `role`,
`status`, `created_at`, and `updated_at`; use a composite primary key and
cascading foreign keys to `public.providers(id)` and `public.profiles(id)`.
Maintain `updated_at` with a controlled `SECURITY DEFINER` trigger whose
`search_path` is empty and whose function privileges are revoked.

Revoke all table privileges from `public`, `anon`, and `authenticated`, then
grant only `SELECT` on the table to `authenticated`. Enable RLS and add one
authenticated SELECT policy using `(select auth.uid()) = profile_id`. Add no
write policies. Add a unique partial index permitting only one active owner per
Provider. Regenerate `src/types/database.types.ts`; never edit it manually.

## Modules, routes, actions, and APIs

Membership code belongs under `src/modules/providers`. Add typed role/status
parsers and server-only helpers equivalent to:

- `getCurrentProviderMembership(providerId)` — returns the current user's
  membership or `null` for invalid input, missing claims, or no matching row;
- `hasCurrentProviderMembership(providerId, role?)` — returns a boolean and
  treats only an active membership with an allowed role as authorized;
- `requireCurrentProviderMembership(providerId, role?)` — throws the existing
  unauthenticated/forbidden/authorization lookup errors as appropriate and
  returns the active membership.

Helpers must use the existing SSR client and verified claims, never accept a
client-supplied profile ID, and never create a route, Server Action, API route,
page, or management workflow in this task.

## Validation and tests

Run the repository's local Supabase start/status workflow as supported, then
`npm run db:reset`, `npm run db:lint`, and `npm run db:types`. Add and run a
dedicated local membership RLS script proving: each authenticated user sees
only their own rows; anonymous reads are denied; authenticated and anonymous
writes are denied; a second active owner is rejected; invalid foreign keys are
rejected; and Provider/Profile deletion cascades membership rows in the local
fixture. Run unit tests, format, lint, typecheck, build, credential-free E2E,
and `git diff --check`. Do not mutate hosted Supabase.

## Authorization and security checklist

- Provider membership is domain-scoped and is not encoded in
  `public.platform_role`, Auth metadata, JWT claims, or Profiles columns.
- Server identity comes from verified `auth.getClaims()`/`auth.uid()` RLS,
  never from request payloads or browser state.
- Private membership rows have explicit least-privilege grants and RLS.
- No service-role/admin client, secret, raw token, or private database detail
  is exposed or logged.
- Inactive memberships never authorize Provider access.
- No client mutation path can self-assign ownership or staff access.
- Foreign keys, owner uniqueness, and timestamps are database-enforced.

## Acceptance Criteria

1. `public.provider_memberships` exists with typed owner/staff roles,
   active/inactive lifecycle, composite identity, timestamps, and cascading
   Provider/Profile references.
2. Database integrity permits at most one active owner per Provider and rejects
   invalid references.
3. Authenticated users can read only their own membership rows; anonymous
   users cannot read; normal clients cannot mutate.
4. Server helpers enforce active Provider-scoped membership using verified
   identity and do not consult platform roles.
5. Generated types, documentation, unit tests, local RLS validation, and
   repository quality gates pass.

## Definition of Done

The migration, generated types, server helpers, tests, documentation, and this
spec are uncommitted and review-ready. No hosted mutation, management
workflow, platform-role redesign, or TASK-011 work is included.

## Developer rules

Use existing dependencies and Supabase conventions, preserve strict typing,
never hand-edit generated types, do not weaken RLS or validation to pass tests,
and record any unresolved business rule as `TODO-BUSINESS-RULE`.

## Reviewer focus

Check domain separation from platform roles, private row isolation, explicit
grants, denied mutation, active-owner uniqueness, cascading integrity, verified
identity, fail-closed helpers, generated type fidelity, and absence of claim,
invitation, or staff-management functionality.
