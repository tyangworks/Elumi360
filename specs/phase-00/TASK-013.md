# Elumi360 — TASK-013 Provider Claim Workflow

**Task ID:** TASK-013
**Phase:** Phase 00 — Public Alpha
**Status:** READY FOR DEVELOPMENT
**Depends on:** TASK-012 Public Provider Directory; Authentication, Profiles,
Provider, Provider Membership, UI, i18n, and Supabase foundations
**Autonomous range:** TASK-013 through TASK-015; TASK-015 is the hard stop.

## Objective

Allow an authenticated user to submit one controlled claim request for an
existing public Provider while preserving the distinction between Auth
identity, application profile, Provider entity, Provider membership, and claim
request. A claim request is an unapproved request record; it does not create or
change Provider membership and it does not grant Provider access.

## Dependencies and architectural baseline

Preserve the modular monolith, Next.js 16 App Router, strict TypeScript,
Server Components by default, shared UI and i18n foundations, existing SSR
Supabase factories, verified `auth.getClaims()` identity boundary,
migration-first schema workflow, generated database types, least-privilege
grants, and current Provider Membership semantics. Do not introduce a
service-role/admin client, OAuth, a permission framework, or a new credential.

## Binding decisions

- A claim targets an existing Provider by Provider UUID. The claimant profile
  UUID is always derived server-side from verified Auth claims.
- Only authenticated users may submit claims. Anonymous users are directed to
  sign in and no claim data is written.
- A claim may target a Provider visible through the existing public Provider
  boundary. Invalid, inactive, or nonexistent Providers fail closed without
  exposing private records.
- A claimant may have at most one `pending` claim for a given Provider. A
  repeated submission returns a safe duplicate result and does not create a
  second request. Multiple different authenticated claimants may remain
  pending for the same Provider until TASK-014 reviews them.
- This task owns only `pending` and `withdrawn` request states. It does not
  approve, reject, publish, or create memberships. Approval/rejection and the
  resulting membership transition belong to TASK-014.
- Claim requests contain no verification document, payment, CRM, or free-form
  business workflow. A minimal optional claimant note is not included because
  the current roadmap does not define its retention or moderation rules.
- Claim request reads are private to the submitting profile. Admin review
  access is deliberately added by TASK-014.

## Scope

- A `provider_claim_requests` schema with Provider/profile references, status,
  timestamps, integrity constraints, and a partial uniqueness rule for
  pending requests.
- RLS and least-privilege grants for authenticated claimant insert/select only.
- Typed Provider claim module with safe UUID/provider validation and a server
  action for submission.
- A public Provider detail call-to-action for authenticated users and a
  sign-in-safe return path for unauthenticated users.
- A protected claim submission route or form state with success, duplicate,
  validation, unauthenticated, unavailable Provider, and generic failure
  handling.
- English/French copy using the existing i18n boundary.
- Unit, integration, route/component, and credential-free E2E coverage where
  practical, plus regression coverage for public directory and auth routes.
- Documentation of claim boundaries and security behavior.

## Explicit out of scope

Admin dashboard or admin claim review; approval, rejection, publication, or
membership creation; Provider or membership management; invitations; evidence
uploads; email notifications; programs, sessions, locations, inventory, CRM,
registration, payments, billing, reviews, ranking, crawler/import changes,
generic RBAC, service-role clients, hosted Supabase mutation, TASK-014,
TASK-015, TASK-016, or any later roadmap domain.

## Database/schema/migrations

Add one new migration, named with the repository timestamp convention, creating:

- `public.provider_claim_request_status` enum with `pending` and `withdrawn`.
- `public.provider_claim_requests` with `id uuid` primary key,
  `provider_id uuid not null references public.providers(id) on delete cascade`,
  `claimant_profile_id uuid not null references public.profiles(id) on delete cascade`,
  `status` defaulting to `pending`, and database-maintained `created_at` and
  `updated_at` timestamps.
- A partial unique index on `(provider_id, claimant_profile_id)` where
  `status = 'pending'`.
- An updated-at trigger using a controlled `SECURITY DEFINER` search path.

Revoke table access from `public` and `anon`; grant authenticated `SELECT` and
`INSERT` only. Enable RLS. The select policy must require
`auth.uid() = claimant_profile_id`; the insert policy must require the same
identity and a pending request. No client update/delete grant or policy is
added in this task. Preserve existing migration history and regenerate
`src/types/database.types.ts` from the local schema; never hand-edit it.

## Modules

- `src/modules/providers/claim/types.ts` for generated row aliases and safe
  claim result types.
- `src/modules/providers/claim/validation.ts` for strict Provider UUID input.
- `src/modules/providers/claim/server.ts` for verified identity, public Provider
  existence check, and typed claimant-scoped reads/writes.
- `src/modules/providers/claim/actions.ts` for the server action and safe action
  state mapping.
- Tests remain adjacent under `src/modules/providers/claim/__tests__/`.

## Pages/routes and UI

- Extend `/providers/[slug]` with an accessible claim CTA.
- Add a protected `/account/provider-claims` page or equivalent route-scoped
  form surface for the current user's submission result and pending claims.
- Preserve public Provider detail behavior and route-scoped not-found/error
  states. Do not expose claim rows on public pages.
- Use existing AppShell, form primitives, loading/error patterns, safe internal
  redirects, and localized messages. Do not add a new visual system.

## Server Actions/APIs

Expose a server action such as `submitProviderClaim(providerId: unknown)`.
It must derive claimant identity from `getVerifiedAuthClaims()`, validate the
Provider UUID, use the typed SSR client, and return a discriminated safe result
(`success`, `duplicate`, `unauthenticated`, `invalid`, `unavailable`, or
`error`). Never return raw Supabase errors, tokens, cookies, or private rows.
No public API route is required.

## Validation, errors, and authorization

Fail closed for malformed identifiers, missing claims, inaccessible Providers,
database failures, and uniqueness races. Map a unique-conflict race to the same
safe duplicate outcome. Authorization must never trust a client profile UUID,
hidden field, Auth metadata, `getSession()`, or platform role. Claim submission
must not call or modify Provider membership or platform-role assignments.

## Tests

- Unit: UUID parsing, action input/result mapping, and safe error mapping.
- Integration: verified identity derivation, active Provider lookup, claimant
  UUID insertion, duplicate handling, and no membership mutation.
- Database/RLS when local Supabase is available: anonymous denial, claimant
  owner-only select/insert, cross-user denial, and invalid Provider behavior.
- E2E: authenticated workflow is kept separate from default credential-free
  E2E; credential-free coverage must verify the public CTA/sign-in redirect and
  that no claim data appears publicly.
- Run prior public directory, authentication, profile, and authorization
  regressions.

## Authoritative host validation

Run the repository scripts and, where applicable, `supabase start/status`,
`db:reset`, `db:lint`, `db:types`, local RLS integration validation, the
credential-free E2E gate, and `git diff --check`. Distinguish
REPOSITORY-VERIFIED, HOST-VERIFIED, and UNVERIFIED evidence; never fabricate
host results. Do not mutate hosted Supabase.

## Documentation

Add `docs/PROVIDER_CLAIMS.md` describing the identity layers, pending-only
scope, claimant privacy, RLS boundary, and the TASK-014 handoff. Update only
the project documentation needed to describe this completed capability; do not
mark the task complete in `docs/PROJECT_STATE.md`.

## Security checklist

- [ ] No service-role/admin client or new secret.
- [ ] Claimant identity comes from verified `auth.getClaims()`.
- [ ] RLS, grants, foreign keys, and pending uniqueness are migration-backed.
- [ ] Public routes expose no claim rows or private error details.
- [ ] Redirect paths are internal and sanitized.
- [ ] Generated database types are regenerated, not edited manually.
- [ ] No production/hosted schema or data mutation.

## Acceptance Criteria

1. An authenticated user can submit a claim for an existing public Provider.
2. The persisted request is linked to the verified profile and Provider, starts
   pending, and never creates a Provider membership.
3. A repeated pending claim by the same claimant/provider is handled safely
   without a duplicate row.
4. Anonymous, malformed, unavailable, cross-user, and database-error cases
   fail safely with localized accessible feedback.
5. Claim rows are private under least-privilege grants and RLS; public browse
   and detail routes remain unchanged except for the CTA.
6. Required repository and available host validation passes, with evidence
   accurately classified.

## Definition of Done

Implementation, migration, genuinely regenerated types, tests, documentation,
security review, and required validation are complete; current-task changes
remain uncommitted; `pilot.ps1 ready-for-review -Task 13` has been invoked and
verified. TASK-014 and TASK-016 are not started.

## Developer rules

Follow `AGENTS.md`, preserve unrelated work, use `apply_patch` for edits, use
new migrations for schema changes, and stop only for a genuine blocker. Record
any newly discovered unresolved product decision as `TODO-BUSINESS-RULE` and
report it; do not silently invent a broader workflow.

## Reviewer focus

Check identity derivation, Provider visibility checks, RLS/grants, uniqueness
under concurrent submission, safe error/redirect handling, generated types,
membership non-mutation, public privacy, localization/accessibility, and that
TASK-014 approval operations were not pulled into TASK-013.
