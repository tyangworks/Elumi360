# Elumi360 Master Task Index

Canonical future-task roadmap for the autonomous-development pilot. This is a
roadmap, not a task specification.

## Completed foundation

- TASK-001 — Repository Foundation — completed: `7ad7664`, `task-001-complete`
- TASK-002 — Environment Configuration — completed: `cc1e0b7`, `task-002-complete`
- TASK-003 — Supabase Foundation — completed: `d606792`, `task-003-complete`
- TASK-004 — Authentication Foundation — completed: `d1607b2`, `task-004-complete`
- TASK-005 — Profiles Foundation — completed: `4854e36`, `task-005-complete`
- TASK-006 — Role Framework — completed: `6728265`, `task-006-complete`

## Approved autonomous pilot range

### TASK-007 — UI System Foundation

Objective: Establish the complete reusable Elumi360 application UI system and
shell on the existing Next.js/Tailwind/shadcn foundation.

Major scope:

- design tokens and theme conventions
- reusable application shell
- responsive navigation, header, and footer structure
- authenticated/public layout primitives
- shared loading, empty, error, and skeleton patterns
- justified reusable form/display primitives
- accessibility baseline and responsive behavior
- UI-focused unit/E2E validation

Major out-of-scope: Provider business model; Family business model; i18n;
marketplace business pages; admin capabilities; billing/payments; CRM;
inventory.

Depends on: TASK-006.

### TASK-008 — Internationalization Foundation

Objective: Establish reusable multilingual/i18n architecture without coupling
translations to future business domains.

Major scope:

- localization framework integrated with Next.js
- supported-locale model
- locale resolution/routing strategy
- translation resource structure
- language switch behavior
- server/client translation boundaries
- date, number, and currency formatting conventions
- localized metadata where appropriate
- tests and documentation

Major out-of-scope: translating future Provider/Program/CRM content; machine
translation or AI translation workflows; provider-managed translations;
locale-specific business models.

Depends on: TASK-007.

### TASK-009 — Provider Foundation

Objective: Introduce Provider as the first core business entity without
coupling Provider existence to a logged-in owner.

Architectural intent: A Provider can exist independently so Elumi360 can later
support prebuilt provider pages that may subsequently be claimed.

Major scope:

- canonical Provider entity
- stable identity and lifecycle fields required at foundation level
- database constraints
- appropriate public/private visibility design
- migration, RLS, and grants
- server module boundary
- basic foundation-level read behavior
- generated types, tests, and documentation

Major out-of-scope: Provider memberships/ownership/staff; provider claim
workflow; Locations; Programs; Sessions; inventory; CRM; registration;
payments; reviews; admin management UI.

Depends on: TASK-006; TASK-008 for user-facing foundation conventions.

### TASK-010 — Provider Membership Foundation

Objective: Connect authenticated application profiles to Providers through
domain-scoped membership/authorization rather than global platform roles.

Architectural intent: Provider ownership/staff relationships are
Provider-scoped membership facts and must not be represented as
`public.platform_role` values.

Major scope:

- Profile ↔ Provider membership model
- minimal membership-role semantics required for ownership/access
- RLS and grants
- server authorization helpers
- membership integrity/lifecycle
- local RLS/integration validation
- generated types, tests, and documentation

Major out-of-scope: provider claim workflow unless strictly required for
membership integrity; invitations; staff management UI; Locations; Programs;
Sessions; inventory; CRM; registration; payments; billing; reviews; admin
dashboard.

Depends on: TASK-009; TASK-006 authorization foundation.

## Pilot operating rules

- TASK-007 through TASK-010 are the only authorized autonomous pilot range.
- TASK-011 must not start automatically.
- Only one task may be active at a time.
- Each task requires specification → Developer → full local validation → Independent Reviewer → fixes/re-review if required → APPROVE → closure commit/tag → `PROJECT_STATE.md` update.
- Reviewer approval is mandatory before closure.
- Maximum three automatic fix/review cycles per task.
- Stop and escalate only for material architecture/product conflicts, destructive or unrecoverable operations, hosted/production mutation, new credentials/paid services, unknown worktree changes, or unresolved repeated failures.
- Normal lint, typecheck, test, RLS, E2E, and migration failures must be diagnosed and fixed automatically.
- Full Access agents perform local Windows/Podman/Supabase validation themselves.
- Hosted Supabase mutation remains forbidden.
- TASK-010 closure ends the pilot and must result in `PILOT_COMPLETE / STOP`.
