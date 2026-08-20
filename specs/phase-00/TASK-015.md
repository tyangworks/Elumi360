# Elumi360 — TASK-015 Public Alpha Launch Readiness

**Task ID:** TASK-015
**Phase:** Phase 00 — Public Alpha
**Status:** READY FOR DEVELOPMENT
**Depends on:** TASK-011, TASK-012, TASK-013, TASK-014, and all completed
engineering foundations
**Hard stop:** This is the final autonomous task. TASK-016 and all later work
are out of scope.

## Objective

Make the completed Public Alpha path safe, coherent, deployable, and
operationally ready for limited real-user access. The readiness surface covers
public Provider browse/search/detail, email/password registration and sign-in,
authenticated Provider claim submission and pending-claim visibility, and
platform-admin publication and claim review operations.

## Dependencies and architectural baseline

Preserve the modular monolith, Next.js 16 App Router, React 19, strict
TypeScript, Tailwind/shadcn UI primitives, Vitest, React Testing Library,
Playwright, Supabase SSR factories, verified `auth.getClaims()` identity,
database-owned platform roles, Provider-scoped memberships, active-only public
Provider visibility, and the existing migration-first local Supabase workflow.
Server Components remain the default. No service-role or other elevated
application client is introduced.

## Binding decisions

- Launch readiness is a cross-cutting hardening and verification task, not a
  new business domain.
- Existing public, Auth, claim, and admin routes remain the product surface;
  changes are limited to correctness, safe failure states, accessibility,
  security headers/configuration, health/readiness evidence, and documentation.
- The application remains credential-free in the default E2E suite. Supabase
  Auth/Profile workflows remain separate local-auth workflows.
- No hosted Supabase mutation, production deployment, paid service, external
  credential, analytics system, email provider, queue, or monitoring vendor is
  required by this task.
- Launch approval is evidence-based: every gate is recorded as
  `REPOSITORY-VERIFIED`, `HOST-VERIFIED`, or `UNVERIFIED`; no unavailable host
  result may be represented as a pass.

## Scope

- Audit and harden the completed Public Alpha routes and shared error/loading/
  empty states without changing their business ownership.
- Add regression coverage for public browse/search/detail, safe Auth redirects,
  claim privacy and safe failure, admin route protection, and public active-only
  visibility.
- Verify all existing database/RLS workflows and add only narrowly scoped
  launch-readiness assertions where a current route or boundary is missing
  coverage.
- Add production-safe response/security configuration that does not expose
  secrets or weaken local development.
- Add a non-sensitive health/readiness contract suitable for deployment smoke
  checks. It must not reveal environment values, database credentials, Auth
  state, private rows, or stack traces.
- Add public-alpha readiness documentation with deployment prerequisites,
  environment boundary, migration procedure, rollback/stop conditions,
  validation matrix, privacy/security checklist, and explicit post-task
  handoff.
- Keep the existing English/French message boundary and add localized copy only
  for readiness-related user-visible states that are actually introduced.

## Explicit out of scope

Programs, sessions, occurrences, locations, inventory, CRM, registrations or
enrollments as a business domain, payments, billing, reviews, messaging,
notifications, provider editing, membership management, role management,
impersonation, crawler scheduling, queues, analytics, feature flags, email
delivery, OAuth/MFA/password-reset expansion, service-role clients, hosted or
production schema/data changes, new secrets, deployment execution, TASK-016,
and every later roadmap task.

## Database/schema/migrations

No schema change is expected. If implementation discovers a genuinely required
schema change, it must stop for review rather than silently expanding this
readiness task. Existing migrations, grants, RLS, security-definer functions,
and generated database types remain authoritative. Never edit
`src/types/database.types.ts` manually.

## Constraints, functions, triggers, grants, and RLS

Preserve all existing constraints, triggers, RPC authorization checks, least-
privilege grants, and active-only/public versus private/authenticated RLS
boundaries. Launch checks must prove that anonymous users cannot read claim,
membership, import, or admin-operation data; non-admin users cannot invoke
admin operations; and public routes expose only active Providers. No policy may
be weakened to make a readiness test pass.

## Modules and routes

Use the existing module boundaries. Expected areas are `src/app`,
`src/modules/auth`, `src/modules/providers`, `src/modules/admin/operations`,
`src/lib`, and the existing shared UI primitives. Review, and change only when
needed, `/`, `/providers`, `/providers/[slug]`, `/sign-in`, `/sign-up`,
`/account`, `/account/provider-claims`, `/admin/operations`, and `/api/health`.
No new business route is introduced.

## Server Actions/APIs

Preserve existing typed server actions and verified server authorization. Any
readiness endpoint must return a stable minimal JSON contract and safe status
codes without raw exceptions, request cookies, environment values, or private
data. Do not add a public API for business operations.

## Validation, error handling, and authorization

Malformed input, missing identity, unavailable/inactive Providers, duplicate
claims, denied admin access, database failures, and unexpected runtime errors
must fail closed with safe localized UI or safe non-sensitive endpoint output.
Internal errors must not reach browser responses. Redirects remain internal and
sanitized. Server authorization derives identity from verified claims and never
trusts client role/profile fields, Auth metadata, hidden inputs, or sessions as
proof.

## Unit and integration tests

- Run the full Vitest suite and add regression tests for any corrected launch
  bug, safe error mapping, health contract, headers, or route boundary.
- Run `test:authorization:rls`, `test:providers:rls`,
  `test:provider-memberships:rls`, `test:provider-imports:rls`,
  `test:provider-claims:rls`, and `test:admin-operations:rls` after a clean
  local reset.
- Verify migration lint and regenerated types even when no new migration is
  added.

## E2E

The credential-free Playwright suite must verify the public route flow,
active-only Provider behavior, safe Auth redirect behavior, no public claim or
admin data leakage, and health endpoint behavior. Authenticated Supabase E2E
remains separate and must not become a default credential requirement.

## Authoritative host validation

Use the Windows Podman Desktop/WSL2 reduced local Supabase host directly where
available. Run actual repository scripts: Supabase start/status, clean db
reset, db lint, db types, all listed RLS scripts, format check, lint,
typecheck, unit tests, build, credential-free Playwright E2E, post-E2E build,
and `git diff --check`. Record actual outcomes with the required evidence
classification. Clean up local test processes and do not touch hosted systems.

## Documentation

Add `docs/PUBLIC_ALPHA_READINESS.md` describing the supported alpha surface,
security/privacy boundaries, environment prerequisites, migration and rollback
procedure, smoke checks, validation matrix, known limitations, and the hard
stop at TASK-015. Do not mark TASK-015 complete in `docs/PROJECT_STATE.md`
during development.

## Security checklist

- [ ] No service-role/admin application client, new secret, or hosted mutation.
- [ ] Verified claims remain the only server identity proof.
- [ ] Public responses contain only active Provider data and no private rows.
- [ ] Claim, membership, import, and admin-operation privacy remains enforced.
- [ ] Safe redirects, error messages, cookies, and headers reveal no secrets.
- [ ] Health/readiness output is non-sensitive and bounded.
- [ ] No passwords, tokens, cookies, raw payloads, or stack traces are logged
      or returned.
- [ ] Generated types are regenerated rather than hand-edited.
- [ ] No later product domain or TASK-016 work is introduced.

## Acceptance Criteria

1. The complete Public Alpha route flow is covered by passing repository and
   available host validation with accurate evidence classification.
2. Anonymous users can browse only active Providers, receive safe Auth CTAs,
   and cannot observe claim, membership, import, or admin-operation data.
3. Authenticated claim submission and pending-claim behavior preserve verified
   identity, privacy, duplicate safety, and safe failures.
4. Admin publication and claim review preserve database authorization,
   transactionality, conflict safety, and localized accessible feedback.
5. Health/readiness and response hardening are safe for deployment smoke checks
   and disclose no secrets or private application state.
6. A complete Public Alpha readiness document and validation matrix exist, with
   no unapproved credentials, hosted changes, later domains, TASK-016 work, or
   task-complete PROJECT_STATE update.

## Definition of Done

Readiness implementation, regression tests, documentation, security review,
and required local validation are complete; current-task changes remain
uncommitted; `pilot.ps1 ready-for-review -Task 15` is invoked and verified.
TASK-016 is never started, planned, or implemented. TASK-015 is the hard stop.

## Developer rules

Follow `AGENTS.md`, preserve completed TASK-011 through TASK-014 behavior, use
`apply_patch` for edits, use migrations only if explicitly proven necessary,
do not weaken tests or authorization, do not commit/tag, do not update
`PROJECT_STATE.md` as complete, and record any unresolved product choice as
`TODO-BUSINESS-RULE` instead of guessing.

## Reviewer focus

Check public active-only privacy, Auth/claim/admin boundaries, safe errors and
redirects, health non-disclosure, security headers/configuration,
accessibility/localization, validation evidence accuracy, deployment/rollback
documentation, clean worktree scope, and strict absence of later-domain or
TASK-016 functionality.
