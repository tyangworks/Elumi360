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

### TASK-016 — Provider Catalog & Ingestion Foundation

Objective: Establish the durable Provider catalog and ingestion foundation.

Owns: canonical Provider fields that genuinely belong to Provider;
crawler/external batch ingestion; normalization, validation, and provenance;
deterministic/idempotent re-import; duplicate detection and candidate handling;
pending/rejected/published import states; and data-quality rules.

No premature Location, Program, Session, or related later-domain modeling.

### TASK-017 — Provider Search & Discovery

Objective: Make canonical Provider data practically searchable and
discoverable.

Owns keyword search, category filtering, locality filtering only when
canonical data supports it, deterministic relevance ranking, stable
sorting/pagination, and realistic search-relevance tests. Ranking must be
understandable: exact/strong name > category > locality > description >
justified completeness > deterministic tie-breaker.

No fake rating, popularity, review, click-through-rate, or advertising signals;
no premature AI/vector search.

### TASK-018 — Public Experience & Bilingual UX

Objective: Turn Provider discovery into a coherent public product experience.

Owns English and Simplified Chinese, with French deprioritized; product
homepage; header/footer; desktop/mobile navigation; search/filter/sort UX;
useful Provider cards/details; prominent Claim Provider CTA; loading, empty,
and error states; responsive behavior; accessibility; and visual hierarchy.

Milestone: TASK-018 complete = LOCAL DEMO-SAFE.

### TASK-019 — Authentication, Claim & Admin Experience

Objective: Make identity, Provider claims, and authorized admin operations
coherent and demonstrable.

Owns Google OAuth using the existing Supabase Auth architecture; preserved
email/password; password recovery where appropriate; safe OAuth callback and
internal `next` handling; Pending/Approved/Rejected Claim UX; authorized Admin
discoverability; improved `/admin/operations`; Provider publication/import
review UX; Claim review UX; and preservation of the database-owned admin role.

No generic RBAC or role-management UI.

Milestone: TASK-019 complete = FULL-FUNNEL DEMO.

### TASK-020 — Public Alpha Release Candidate

Objective: Produce a coherent Public Alpha release candidate.

Owns meaningful deterministic demo Provider data; safe import demo fixtures;
realistic search/relevance regression; English/Chinese full funnel;
desktop/mobile E2E; catalog/import/auth/claim/admin/security regressions;
UX/accessibility consistency; production build; deployment configuration
audit; and Preview readiness documentation/checklist.

Milestone: TASK-020 complete = PUBLIC ALPHA RELEASE CANDIDATE.

## Prepared Provider Marketplace Operations Wave

The following specifications are prepared in `specs/phase-00/`. They are not
started or completed. This wave remains Provider-only and must not introduce
Location, Program, Session, Occurrence, Inventory, Registration, Payments, CRM,
Billing, Reviews, or Messaging.

### TASK-021 — Prototype-to-Production Demo Integration

Completed and closed. The historical specification and implementation remain
authoritative; see the repository completion record and `task-021-complete`.

### TASK-022 — Provider Profile & Catalog Completeness

Owns the canonical Provider profile contract across source/crawler data,
ingestion, normalization, database, search, cards, and detail, including only
explicitly public business contact information and defined EN/ZH behavior.

Depends on: completed TASK-021 and existing Provider/Auth/admin foundations.

### TASK-023 — Admin Console & Provider Management

Owns the Provider-level Admin Console, Provider CRUD/editing, publication
lifecycle, safe archive/restore policy, and existing claim/operations workflows
using the TASK-022 contract and existing Auth/admin role.

Depends on: TASK-022.

### TASK-024 — Provider Import / Export Workbench & Data Quality

Owns preview-first import over the existing TASK-016 ingestion path,
validation/duplicates/retry/partial-failure reporting, Admin-only UTF-8 CSV
export, and incomplete/invalid/duplicate/suspicious Provider data-quality
views.

Depends on: TASK-022 and TASK-023.

### TASK-025 — Provider Governance, Audit & Operational Safety

Owns the smallest append-oriented, redacted, server-attributed audit and
recovery layer for Provider lifecycle, admin edits, imports/exports, and claim
decisions. It is not a general workflow engine.

Depends on: TASK-024.

### TASK-026 — Public Alpha Product & Operations Hardening

Owns integrated browser, mobile, bilingual, accessibility, security, data,
operations, smoke-test, OAuth truthfulness, and documentation readiness across
TASK-022 through TASK-025. It stops the controller before TASK-027.

Depends on: TASK-025.

Globally out of scope for TASK-016 through TASK-020: Programs, Sessions,
Occurrences, Inventory, Registrations, Payments, CRM, Billing, Reviews, and
Messaging.

For TASK-016 through TASK-020, technical PASS alone is insufficient. Canonical
specifications must define applicable Architecture, Engineering, Security,
Data/Import, Search/Relevance, Product, Visual, User Journey, Bilingual,
Mobile, Demo, and Acceptance Criteria, with objective reviewable gates.

## TASK-027–039 Marketplace and Operations Waves

TASK-027 through TASK-031 are CLOSED history with dependency chain
`TASK-027 → TASK-028 → TASK-029 → TASK-030 → TASK-031`. TASK-027 taxonomy is
reused by Providers and Programs; TASK-028 relational Provider membership
authorizes Provider, Location, and Program management; TASK-029 is the
guest-first public IA; TASK-030 is Location; TASK-031 is Program.

The completed foundation wave ended with TASK-035. TASK-036 through TASK-039
are closed history. The currently authorized ordered wave is exactly:

`TASK-036 Admin Console Shell & Operations UX → TASK-037 Provider Data
Completeness & Canonical Intake Contract → TASK-038 Provider Import Workbench
& Automated Mapping → TASK-039 Taxonomy Governance UX & Identifier Automation
→ TASK-040 Provider Portal Shell & Account Entry → TASK-041 Provider Onboarding,
Create & Claim Activation → TASK-042 Provider Profile & Location Management →
TASK-043 Program & Session Management → TASK-044 Occurrence, Capacity &
Publishing Operations → TASK-045 Provider Account Workspace & Multi-Provider
Portfolio → TASK-046 Provider Create & Claim Submission → TASK-047 Provider
Claim Verification & Review Workflow → TASK-048 Provider Context Switching &
Portal UX Completion → STOP before TASK-049`.

Session is a schedulable offering/cohort of a Program, Occurrence is a dated
event belonging to a Session, and Inventory is the concurrency-safe capacity
layer for Occurrences. These layers must not collapse into one another. No
Registration, Payment, Attendance, Family schema, CRM, billing, or TASK-035
scope is authorized. Persistent workers remain A = Developer + Fixer and B =
Independent Reviewer + Closer; STOPPED does not delete or disable workers, and
only the user may do so.

## TASK-036–048 authorized operations wave

TASK-036 through TASK-048 are canonical specifications in `specs/phase-00/`.
TASK-036 through TASK-039 are closed history. TASK-040 through TASK-044 are
authorized one at a time through the current deterministic controller, with a
fresh baseline after each closure. TASK-040 owns the Provider shell; TASK-041
owns create/claim activation; TASK-042 owns Provider profile and Location
management; TASK-043 owns Program and Session management; TASK-044 owns
Occurrence, Capacity, and existing publishing operations. TASK-045 owns the
account-level Provider workspace, TASK-046 owns create/claim submission,
TASK-047 owns Claim verification, and TASK-048 owns Provider context switching
and portal UX completion. TASK-049 owns shell/navigation/auth-state cohesion,
TASK-050 owns onboarding/create/claim UX, TASK-051 owns runtime/data-access
reliability under the title **TASK-051 — Provider Management Module
Reliability & Data Access Hardening**, and **TASK-052 — Provider Portal
Product Experience Consolidation & Acceptance** owns the final Provider
Portal consolidation.
TASK-053 owns post-closure Provider/account acceptance corrections: runtime
truth, minimal account profile, authenticated Provider entry routing,
zero/one/multiple Provider workspace behavior, real sidebar navigation and
module settlement, Create→portfolio integrity, coherent shells, visual
normalization, and real-host reviewer evidence. TASK-054 and later remain
unauthorized.

## TASK-049–053 authorized operations wave (closed history)

TASK-052 — Provider Portal Product Experience Consolidation & Acceptance;
TASK-053 — Provider Portal Post-Closure Acceptance Corrections.

Canonical specifications are in `specs/phase-00/TASK-049.md` through
`TASK-053.md`. This wave is closed history.

## TASK-054–058 Provider product quality reset wave

The authorized ordered wave is exactly:

`TASK-054 Provider Product Blueprint & UX Acceptance Contract → TASK-055
Provider Design System & Unified Application Shell → TASK-056 Account,
Authentication & Provider Entry Rebuild → TASK-057 Provider Management UX
Rebuild → TASK-058 Provider Golden Journey, Visual QA & Release Gate`.

All five canonical specifications are persisted in `specs/phase-00/` before
TASK-054 activation. Each task receives a fresh baseline after the prior task
closes, requires repository, authoritative runtime, product journey, and
visual/interaction evidence where applicable, and is reviewed by Worker B.
The controller hard-stops before TASK-059; TASK-059 and later are not
authorized. This wave raises the existing Provider Portal to product quality
and does not add CRM, enrollment, payments, messaging, staffing, new roles,
ownership, or other later business domains.

## Pilot operating rules

- TASK-054 through TASK-058 are the active authorized autonomous range.
  TASK-049 through TASK-053 are closed history. The controller must stop
  before TASK-059.
- Each task requires its canonical specification before implementation starts.
- Only one task may be active at a time.
- Each task requires specification → Developer → full local validation → Independent Reviewer → fixes/re-review if required → APPROVE → closure commit/tag → `PROJECT_STATE.md` update.
- Reviewer approval is mandatory before closure.
- Maximum four normal Independent Reviewer cycles per task.
- Stop and escalate only for material architecture/product conflicts, destructive or unrecoverable operations, hosted/production mutation, new credentials/paid services, unknown worktree changes, or unresolved repeated failures.
- Normal lint, typecheck, test, RLS, E2E, and migration failures must be diagnosed and fixed automatically.
- Full Access agents perform local Windows/Podman/Supabase validation themselves.
- Hosted Supabase mutation remains forbidden.
- TASK-018 completion marks the local-demo-safe milestone.
- TASK-019 completion marks the full-funnel-demo milestone.
- Only `REVIEWER APPROVE` permits closure and advancement to the next task.
- CRITICAL/HIGH findings or authoritative-host blockers stop automation; they
  must never be fabricated as PASS.
- The controller must mechanically verify all five TASK-054–058 specs before
  activating TASK-054 and must not advance beyond TASK-058.

## Repository reconciliation note

TASK-021 is legitimately complete and closed. Its implementation commit,
`task-021-complete` tag, PROJECT_STATE record, and historical specification are
preserved. The next task is TASK-022; the prior TASK-021 STOPPED controller
state was a recoverable orchestration error, not evidence that TASK-021 should
run again.
