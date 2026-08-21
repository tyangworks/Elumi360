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

## Locked Public Alpha roadmap

TASK-011 through TASK-015 are complete. The next autonomous Public Alpha range
is TASK-016 through TASK-020 inclusive. These tasks extend the completed
Provider, Provider Membership, Authentication, Profiles, Role, and database
foundations; they do not redesign those foundations or pull later product
domains forward.

### TASK-011 — Provider Import Foundation

Objective: Establish a deterministic, controlled path from crawler/source data
through normalization, validation, deduplication, and provenance handling into
the existing Provider domain, producing reviewable imported-provider state.

Depends on: completed Provider Foundation; completed Provider Membership
Foundation; existing database/Supabase foundations.

Out of scope: raw crawler/source records as public data; public directory UI;
provider claims; admin operations UI; programs, sessions, inventory, CRM,
registration, or payment.

### TASK-012 — Public Provider Directory

Objective: Expose public provider listing/discovery, appropriate search and
filtering, and provider detail using publishable Provider records produced by
the existing domain and TASK-011. Raw or unreviewed source records must never
be public directory data.

Depends on: TASK-011; existing Provider Foundation.

Out of scope: claim approval; admin operations; provider membership redesign;
programs, sessions, inventory, CRM, registration, or payment.

### TASK-013 — Provider Claim Workflow

Objective: Allow an authenticated user to submit a controlled claim request
for an existing Provider, preserving the distinction between authenticated
identity, Provider entity, Provider membership, and claim request.

Depends on: TASK-012; Authentication and Profiles foundations; Provider
Foundation; Provider Membership Foundation.

Out of scope: general admin dashboard; unrelated provider management; payment;
CRM; programs, sessions, or inventory. Operational approval/rejection belongs
to TASK-014 except for state transitions strictly required by this task’s
data model. Provider is not a platform-global role.

### TASK-014 — Admin Operations Foundation

Objective: Establish the minimum platform-admin workflow, using the completed
TASK-006 role, to review required imported/provider publication state and claim
requests and approve, reject, or publish only the operations needed for Public
Alpha.

Depends on: TASK-006; TASK-011; TASK-012; TASK-013.

Out of scope: generic RBAC/permission frameworks; impersonation; billing;
CRM; program, session, or inventory administration; unrelated domain
management.

### TASK-015 — Public Alpha Launch Readiness

Objective: Make the completed Public Alpha path safe, coherent, deployable,
and operationally ready for limited real-user access: public browse/search and
provider detail; authenticated registration/sign-in and claim submission; and
platform-admin review with approve/reject/publish operations.

TASK-015 owns launch-critical integration, regression, UX/error-state,
security, operational-readiness, deployment-readiness, and documentation work
genuinely required for this path. It must not use launch readiness to pull
later product domains forward.

Depends on: TASK-011; TASK-012; TASK-013; TASK-014; all required completed
engineering foundations.

Out of scope: programs, sessions, occurrences, inventory, CRM,
registrations/enrollments as a business domain, payments/billing, reviews,
unrelated marketplace expansion, and TASK-016 or later roadmap
implementation.

### TASK-016 — Provider Catalog Quality & Discovery

Objective: Turn the existing Provider/import foundations into a usable catalog
and discovery system.

Owns, as applicable: richer public Provider catalog fields required for
discovery; importer normalization and validation; deterministic deduplication
and duplicate-candidate handling; provenance preservation; safe batch
ingestion; reviewable import state; search; keyword/category/city-or-area
filters where canonical data supports them; sorting; deterministic relevance
ranking; practical discovery indexes; and realistic discovery-query tests.

Search must support practical queries such as Markham swimming, Richmond Hill
piano, Toronto kids art, and Chinese-language service terms when catalog
content supports them. Default relevance must be deterministic and
understandable: exact/strong Provider-name relevance outranks category,
location, description/content, and any justified data-quality/completeness
signal, followed by a deterministic tie-breaker. No ratings, popularity,
advertising bids, click-through rates, reviews, or other nonexistent signals
may be invented. Distance/GIS may be prepared architecturally, but must not be
implemented without reliable geographic data.

Out of scope: Programs, Sessions, Occurrences, Inventory, Registrations,
Payments, CRM, Billing, Reviews, and Messaging.

Acceptance must cover applicable functional, security, data,
search/relevance, user-journey, mobile, and demo behavior. A technically
working implementation that fails objective discovery or safe-ingestion
criteria is not acceptable.

### TASK-017 — Public Experience & Bilingual UX

Objective: Turn the technical Provider Alpha into a coherent user-facing
product.

Public Alpha language priority is English and Simplified Chinese. French is
not a primary Public Alpha language. Owns localization, locale switching,
product homepage, responsive desktop/mobile header/navigation and footer,
Provider discovery UX, search/filter/sort presentation, useful Provider cards
and detail presentation, prominent Claim Provider CTA, useful empty/loading/
error states, visual hierarchy, accessibility, and responsive/mobile quality.
Pages must visibly resemble a usable product and may not be approved merely
because they render.

Acceptance must cover functional, security, data, user-journey, bilingual,
mobile, visual, accessibility, and demo criteria, objectively reviewable on
the supported surfaces.

### TASK-018 — Authentication, Claim & Admin Experience

Objective: Make existing identity, Provider Claim, and Admin Operations
capabilities coherent and demonstrable.

Owns Google OAuth integration through existing Supabase Auth while preserving
email/password auth; password recovery when architecturally appropriate; safe
OAuth callbacks and internal redirects; signed-in navigation; claim
explanation/submission; Pending/Approved/Rejected lifecycle presentation;
authorized admin discoverability; usable admin operations; Provider
import/publication review UX; Claim review UX; and clearer operational identity
presentation than raw UUID-first UI.

Preserve database-owned platform-admin role, verified server identity, and no
client-controlled authorization. No generic role-management UI and no
service-role application client unless explicitly justified by the canonical
task and architecture review.

Acceptance must cover functional, security, data, user-journey, bilingual,
mobile, visual, and demo criteria, including rejection of unsafe identity,
redirect, or authorization behavior.

### TASK-019 — Demo Data & Full-Funnel Validation

Objective: Make the complete Public Alpha demonstrable with deterministic,
meaningful data and prove the full funnel.

Owns deterministic dev/demo Provider data with enough catalog diversity for
search/filter/ranking, safe import fixtures, pending-publication examples,
appropriate claim fixtures, search-relevance acceptance scenarios, bilingual
and desktop/mobile funnel validation, and regression coverage of TASK-016
through TASK-018. Seed data contains no real personal/private data, remains
deterministic, contains no schema DDL, and does not bypass canonical
RLS/security behavior.

The visitor → search → detail → auth → claim → admin review → outcome journey
must be validated end to end. Do not fabricate capabilities merely to make
screenshots look richer. Acceptance must cover functional, security, data,
search/relevance, user-journey, bilingual, mobile, visual, and demo criteria.

### TASK-020 — Public Alpha Release Candidate & Preview Readiness

Objective: Produce a coherent release candidate suitable for public Preview
deployment.

Owns final Public Alpha integration; UX and bilingual consistency; responsive,
accessibility, and regression review; search relevance; import/catalog;
authentication/claim/admin; security; deployment configuration and
environment documentation; Preview build validation; public Demo readiness;
and final smoke-test planning.

Acceptance must cover functional, security, data, search/relevance, visual,
user-journey, bilingual, mobile, accessibility, and demo readiness. TASK-020
must not introduce new product domains and is the HARD STOP.

TASK-021 must not be created, planned, specified, or implemented.

## Pilot operating rules

- TASK-016 through TASK-020 are the authorized autonomous range.
- Each task requires its canonical specification before implementation starts.
- Only one task may be active at a time.
- Each task requires specification → Developer → full local validation → Independent Reviewer → fixes/re-review if required → APPROVE → closure commit/tag → `PROJECT_STATE.md` update.
- Reviewer approval is mandatory before closure.
- Maximum three automatic fix/review cycles per task.
- Stop and escalate only for material architecture/product conflicts, destructive or unrecoverable operations, hosted/production mutation, new credentials/paid services, unknown worktree changes, or unresolved repeated failures.
- Normal lint, typecheck, test, RLS, E2E, and migration failures must be diagnosed and fixed automatically.
- Full Access agents perform local Windows/Podman/Supabase validation themselves.
- Hosted Supabase mutation remains forbidden.
- TASK-020 closure transitions the controller to `ALPHA_COMPLETE / STOP`.
- The controller must never advance to TASK-021.
