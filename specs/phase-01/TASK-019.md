# TASK-019 — Authentication, Claim & Admin Experience

## Objective

Make identity, Provider claims, and authorized admin operations coherent and
demonstrable on the existing Supabase Auth and database-owned role boundaries.
Preserve email/password, add Google OAuth and password recovery where the
existing architecture safely supports them, and expose Pending/Approved/
Rejected claim and admin review experiences without introducing generic RBAC.

## Dependencies and architectural baseline

- TASK-004 authentication, TASK-005 profiles, TASK-006 platform-admin role,
  TASK-010 Provider memberships, TASK-013 claims, TASK-014 operations, and
  TASK-018 public UX are complete.
- Use Next.js App Router, strict TypeScript, `@supabase/ssr`, server actions,
  `auth.getClaims()` for server identity, and existing typed module boundaries.
- Platform admin remains database-owned `public.platform_role`; Provider
  ownership remains domain-scoped membership/claim data, never a global role.

## Binding decisions

- Google OAuth is optional at runtime when provider configuration is absent;
  the UI explains unavailable configuration safely and never exposes secrets.
- Email/password remains available. Password recovery uses Supabase recovery
  links and a safe internal callback/next path only.
- OAuth and recovery callbacks reject external/open redirects and preserve
  cookies through redirects.
- Claim status UI reads database-owned status and clearly distinguishes pending,
  approved, and rejected; no client mutation can set a status.
- Admin discovery is visible only after verified database-owned admin
  authorization; no role-management UI or generic permission framework.

## Scope and out of scope

In scope: Google OAuth start/callback, preserved email/password, recovery UX,
safe next handling, claim status/history UX, authorized admin discoverability,
import publication review UX, claim review UX, and related bilingual/mobile/
E2E/security tests.

Out of scope: new schema unless an existing status/read contract is genuinely
insufficient, role assignment, generic RBAC, memberships redesign, provider
management, Programs, Sessions, Occurrences, Inventory, Registrations,
Payments, CRM, Billing, Reviews, and Messaging.

## Schema, migrations, constraints, functions, triggers

Prefer existing Auth, claim, import, publication, and admin RPC contracts. Any
required schema change must be a new migration followed by local reset, DB lint,
generated types, and tests. Never edit generated types or executed migrations.

## Grants, RLS, authorization, and security

Use existing least-privilege grants/RLS and server authorization helpers. Never
trust client identity, claim status, provider ownership, or admin state. Never
use a service-role application client, expose OAuth secrets, log tokens, or
mutate hosted Supabase. Sanitize all return paths and avoid raw Auth/database
errors in UI.

## Modules, routes, Server Actions/APIs

- Extend `src/modules/auth` and `src/app/auth` for OAuth/recovery callbacks.
- Extend `src/modules/providers/claim` for status reads/presentation only.
- Extend `src/modules/admin/operations` and `/admin/operations` for authorized
  review controls using existing server functions.
- Preserve `/sign-in`, `/sign-up`, `/account/provider-claims`, and existing
  claim/admin server action boundaries; add no public API unless required.

## Validation and error handling

Validate email/password and recovery inputs at existing boundaries. Normalize
and constrain IDs/decisions. Render localized success, pending, rejected,
unauthorized, unavailable, and failure states without raw errors or secrets.
All redirects are same-origin internal paths with safe fallback destinations.

## Tests, host validation, and E2E

- Unit tests for OAuth/recovery URLs, redirect sanitization, auth states, claim
  status rendering, admin authorization/error states, and bilingual resources.
- RLS/integration tests for status visibility and admin-only operations where
  existing local workflows apply; no hosted mutation.
- Playwright desktop/mobile tests for email/password, configured/unconfigured
  OAuth behavior, recovery entry, claim pending/status, unauthorized admin
  hiding/redirect, and authorized admin review where credentials are available.
- Run format, lint, typecheck, full tests, build, Playwright, relevant DB/RLS,
  and `git diff --check`.

## Product acceptance criteria

- A visitor can understand how to sign in, recover access, find a Provider,
  submit a claim, and see the claim’s current status.
- A provider claimant sees accurate Pending/Approved/Rejected states and no
  false promise of approval.
- A non-admin cannot discover or operate admin review controls; an authorized
  admin can find and complete the existing publication/claim review workflow.
- English and Simplified Chinese identity, claim, and admin states are natural
  and complete where owned; French remains supported legacy copy.
- Mobile layouts remain usable, accessible, and free of horizontal overflow.
- Demo behavior is deterministic and safe when OAuth or local credentials are
  unavailable; the UI explains the next step instead of failing opaquely.

## Documentation and security checklist

- Update authentication, authorization, claims, admin operations, and demo
  documentation for changed routes/configuration.
- [ ] No secrets or real `.env` files committed.
- [ ] No service-role/admin client added.
- [ ] `getClaims()` remains the identity proof.
- [ ] OAuth/recovery return paths are internal and sanitized.
- [ ] Provider ownership is not a platform role.

## Definition of Done

The identity, recovery, claim-status, and authorized admin experiences are
implemented within existing boundaries, fully validated, documented, and left
uncommitted; `pilot.ps1 ready-for-review -Task 19` is invoked and verified.
Do not update `PROJECT_STATE.md`, commit, tag, close, or start TASK-020.

## Reviewer focus

Check identity trust, OAuth/recovery redirect safety, cookie preservation,
provider/admin authorization, claim state correctness, bilingual/mobile UX,
error handling, demo behavior without credentials, no generic RBAC, and no
later-domain scope creep.
