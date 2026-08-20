# Elumi360 — TASK-014 Admin Operations Foundation

**Task ID:** TASK-014
**Phase:** Phase 00 — Public Alpha
**Status:** READY FOR DEVELOPMENT
**Depends on:** TASK-006 platform admin role; TASK-011 Provider Import
Foundation; TASK-012 Public Provider Directory; TASK-013 Provider Claim
Workflow
**Autonomous range:** TASK-013 through TASK-015; TASK-015 is the hard stop.

## Objective

Establish the minimum platform-admin workflow required for Public Alpha:
review private imported/provider publication state, publish valid imported
Providers, and approve or reject pending Provider claim requests. Use the
completed database-owned `admin` platform role and preserve the distinction
between platform administration, Provider membership, Provider entities,
imports, and claims.

## Dependencies and architectural baseline

Preserve the modular monolith, Next.js 16 App Router, strict TypeScript,
Server Components by default, existing UI/i18n foundations, Supabase SSR
factories, verified `auth.getClaims()` identity boundary, migration-first
workflow, generated database types, active-only public Provider RLS, private
import/claim boundaries, and existing Provider Membership integrity. Do not
introduce service-role/admin application clients, generic RBAC, impersonation,
OAuth, queues, external services, or new credentials.

## Binding decisions

- `admin` remains the only platform-global role and is the sole authorization
  boundary for this workflow. Provider ownership and staff remain domain
  memberships, never platform roles.
- Admin list reads may expose only operational fields needed for review. Raw
  import payloads remain private to the server/database boundary and are not
  rendered in the browser UI.
- Only an import record with a linked Provider and `pending` status can be
  published. Publication atomically sets the Provider to `active`, marks the
  import record `published`, and completes its batch when no pending records
  remain. Invalid and duplicate records cannot be published.
- Only `pending` claim requests can be reviewed. Rejecting sets `rejected`
  without changing Provider membership. Approving sets `approved` and creates
  or promotes the claimant's active Provider `owner` membership in the same
  database transaction.
- Approval fails safely without changing the claim when another active owner
  already exists for the Provider. An existing membership row for the
  claimant may be promoted to active `owner`; the existing composite identity
  and one-active-owner constraint remain authoritative.
- Admin operations are explicit, narrow actions: publish an import record and
  approve/reject a claim. No bulk operation, editing, deletion, import rerun,
  provider profile editing, membership management, or audit-log product is
  introduced.
- Admin pages are protected server-side and fail closed. Non-admin users are
  redirected to sign-in when unauthenticated and receive a safe forbidden/not
  found result when authenticated without the role.

## Scope

- A migration extending claim lifecycle with `approved` and `rejected`, adding
  `published` import-record state, admin read policies/grants, and narrow
  security-definer RPCs for publication and claim review.
- Typed admin operations module with verified-admin server reads/actions and
  safe discriminated outcomes.
- Protected `/admin/operations` page listing pending import/provider review
  items and pending claims with accessible empty, error, and conflict states.
- Publish, approve, and reject controls using existing UI primitives and
  localized English/French copy.
- Database-backed transaction tests, admin/non-admin/anonymous RLS tests,
  unit/server/action/component tests, credential-free route regression, and
  prior-task regressions.
- Documentation of the operational boundary and TASK-015 handoff.

## Explicit out of scope

Generic RBAC or permission frameworks; role assignment UI/API; impersonation;
service-role clients; import ingestion changes; crawler/queue/scheduling;
Provider editing or deletion; membership invitations or staff management;
evidence/document verification; email notifications; audit logs; programs,
sessions, locations, inventory, CRM, registration, payments, billing, reviews,
unrelated admin domains, TASK-015 launch readiness, TASK-016, or any later
roadmap implementation.

## Database/schema/migrations

Add one new migration using the repository timestamp convention. It must:

- Extend `public.provider_claim_request_status` with `approved` and
  `rejected`.
- Extend `public.provider_import_record_status` with `published`.
- Preserve all existing constraints and timestamps.
- Preserve the TASK-011 no-grant boundary on private import tables. Add
  tightly scoped admin-checked read RPCs for operational import and claim
  lists; retain claimant-only direct claim reads and no anonymous access. Admin
  reads must not rely on broad table grants.
- Add `public.publish_provider_import_record(uuid)` as a tightly scoped
  `SECURITY DEFINER` function with `set search_path = ''`. It must verify the
  admin role, lock and validate the pending linked import record, activate the
  Provider, mark the record published, and complete the batch only when no
  pending records remain. Grant execute only to authenticated.
- Add `public.review_provider_claim_request(uuid, text)` as a tightly scoped
  `SECURITY DEFINER` function with `set search_path = ''`. It must verify the
  admin role, lock a pending claim, accept only `approve` or `reject`, reject
  by marking the request rejected, or approve by safely ensuring/promoting an
  active owner membership before marking the request approved. An active owner
  conflict must abort without changing either row. Grant execute only to
  authenticated and revoke all other function privileges.
- Add `public.get_admin_import_records()` and
  `public.get_admin_claim_requests()` as admin-checked, security-definer read
  functions returning only operational columns (never raw payloads). Grant
  execute only to authenticated and revoke all table/function privileges not
  explicitly required.
- Use explicit schema-qualified names, controlled search paths, and safe
  exception messages. Do not expose raw payloads or private error details.

Regenerate `src/types/database.types.ts` from the local schema. Never
hand-edit generated types.

## Modules

- `src/modules/admin/operations/types.ts` for generated row aliases and safe
  list/action result types.
- `src/modules/admin/operations/server.ts` for verified-admin reads and typed
  RPC calls.
- `src/modules/admin/operations/actions.ts` for publish/approve/reject server
  actions and safe localized message keys.
- `src/modules/admin/operations/components/operations-panel.tsx` for the
  accessible client controls.
- Tests belong under `src/modules/admin/operations/__tests__/` and adjacent
  component/route test files.

## Pages/routes

- Add protected `/admin/operations` using the authenticated AppShell.
- Render pending import records with provider identity, normalized name/slug,
  source key/run identity, record status, and a publish control only when the
  record is eligible.
- Render pending claims with Provider identity, claimant profile UUID, and
  approve/reject controls. Do not render raw payloads, email guesses, tokens,
  or unrelated profile data.
- Preserve public directory/detail behavior. Add only the minimum navigation
  or route protection required to reach the admin page; do not expose an admin
  link to non-admin users.

## Server Actions/APIs

Implement typed server actions equivalent to:

- `publishProviderImportRecord(recordId: unknown)`
- `reviewProviderClaimRequest(claimId: unknown, decision: unknown)`

Each action must validate UUID/decision input, require verified current admin
authorization, call the matching typed RPC, map known conflict/unavailable
states safely, revalidate `/admin/operations` and affected public Provider
paths, and never return raw Supabase errors. No public API route is required.

## Validation, errors, and authorization

Malformed IDs, invalid decisions, missing identity, non-admin callers,
non-pending records, invalid/duplicate imports, unavailable Providers, active
owner conflicts, RPC failures, and concurrent races must fail closed with safe
localized feedback. Database functions remain the final authorization and
transaction boundary; server checks are defense in depth. Do not trust client
role state, Auth metadata, custom claims, hidden fields, or client-provided
profile identity.

## Tests

- Unit: ID/decision parsing, action result mapping, safe error localization,
  and eligibility rules.
- Server/integration: verified-admin enforcement, typed RPC arguments,
  publication and claim review outcomes, revalidation, and safe failure
  mapping.
- Component/route: admin lists, pending/empty/error states, controls, and
  forbidden/unauthenticated behavior.
- Local RLS/integration: admin can read and invoke only scoped operations;
  non-admin and anonymous users cannot read private operational rows or invoke
  RPCs; publication activates only valid pending imports; claim rejection does
  not create membership; approval creates/promotes one owner; owner conflicts
  roll back atomically.
- E2E: credential-free suite verifies the admin route remains protected and
  public directory/detail regressions remain intact. Supabase-authenticated
  admin workflow tests remain in the separate local-auth workflow.

## Authoritative host validation

Run `npm run supabase:start`, `npm run supabase:status`, `npm run db:reset`,
`npm run db:lint`, `npm run db:types`, the dedicated admin RLS script, prior
Provider/import/membership/authorization RLS regressions, formatting, lint,
typecheck, unit tests, build, credential-free Playwright E2E, post-E2E build,
and `git diff --check` using actual repository scripts. Distinguish
REPOSITORY-VERIFIED, HOST-VERIFIED, and UNVERIFIED evidence. Never mutate
hosted Supabase.

## Documentation

Add `docs/ADMIN_OPERATIONS.md` describing the admin-only boundary, import
publication lifecycle, claim review/membership transaction, conflict behavior,
privacy rules, and TASK-015 handoff. Do not update `docs/PROJECT_STATE.md` as
task-complete during development.

## Security checklist

- [ ] No service-role/admin application client or new secret.
- [ ] Every server decision uses verified `auth.getClaims()` and the database
      `admin` role boundary.
- [ ] RPCs are narrow, transactional, schema-qualified, security-definer with
      controlled search paths and explicit grants.
- [ ] Raw payloads and private claimant data are not exposed in public/admin UI
      beyond the minimum operational fields.
- [ ] RLS denies anonymous/non-admin reads and mutations.
- [ ] Provider publication and claim approval cannot partially commit.
- [ ] Generated types are regenerated, not edited manually.
- [ ] No hosted/production schema or data mutation.

## Acceptance Criteria

1. Verified admins can review pending import/provider and claim state through a
   protected, accessible operations surface.
2. Only an eligible pending import record can be published; publication makes
   its Provider publicly active and records the published state atomically.
3. Admin claim rejection changes only the claim state; approval atomically
   creates/promotes the claimant's active Provider owner membership.
4. Active-owner conflicts, invalid state transitions, non-admin callers,
   anonymous callers, malformed input, and database failures fail safely.
5. Raw import payloads and unrelated private data remain undisclosed, and
   public directory/detail behavior remains active-only and unchanged.
6. Required repository and available host validation passes with accurate
   evidence classification; TASK-015 and TASK-016 are not started.

## Definition of Done

Migration, generated types, admin module/actions/UI, tests, documentation,
security review, and required validation are complete; current-task changes
remain uncommitted; `pilot.ps1 ready-for-review -Task 14` is invoked and
verified. No TASK-015 or TASK-016 work is started.

## Developer rules

Follow `AGENTS.md`, preserve TASK-013 changes, use `apply_patch` for edits, use
new migrations for schema changes, do not weaken authorization to satisfy
tests, and record any newly discovered unresolved product decision as
`TODO-BUSINESS-RULE` rather than inventing a broader admin workflow.

## Reviewer focus

Check admin authorization at both server and database boundaries, RPC
transactionality and rollback, RLS/grants, import publication eligibility,
claim approval/rejection semantics, owner conflict handling, privacy of raw
payloads and claimant data, generated types, accessibility/localization,
public regression safety, and strict absence of generic RBAC or later-domain
functionality.
