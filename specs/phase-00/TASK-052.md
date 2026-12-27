# TASK-052 — Provider Portal Product Experience Consolidation & Acceptance

Status: AUTHORIZED in the TASK-049→TASK-052 wave. Depends on TASK-051 CLOSED; final task; hard stop before TASK-053.

## Objective

Perform final product-quality consolidation of the existing Provider Portal after TASK-049 through TASK-051. Evaluate it as a first-time Provider user, existing Provider manager, Claim applicant, multi-Provider account, and mobile user. Own the complete Provider walkthrough, HIGH/MEDIUM usability fixes within existing Provider scope, UI/interaction and terminology consistency, platform-controlled input reuse, predictable validation, loading/empty/error quality, authenticated-state cohesion, deterministic acceptance coverage, and durable UX documentation. This is not authorization for later business domains.

## Architectural baseline and dependencies

Preserve the Modular Monolith and Provider → Location → Program → Session → Occurrence → Inventory hierarchy. Preserve the authenticated account → Provider Account Workspace model and its canonical managed Providers, pending/needs-information/rejected Claims, and newly created Provider states. A Claim applicant is not a Provider manager; only the approved canonical Provider relationship grants management access.

Reuse the completed account workspace, multi-Provider portfolio, create and Claim submission, private evidence, Claim review lifecycle, context switching, Provider shell/navigation, Profile, Locations, Programs, Sessions, Occurrences/Schedule, Inventory/Capacity, TASK-051 reliability fixes and aggregate RPCs, taxonomy/platform data, Auth, RLS, and Provider authorization. Do not replace them with parallel systems or redesign these domains.

## Product Walkthrough Gate

Before broad UX edits, use a deterministic local authenticated account and fixtures to walk: Provider entry → authentication if required → Workspace; authenticated zero-Provider Workspace with Create Provider and Claim Existing Provider; Create Provider → business information → platform-controlled selections → Location → portfolio/management lifecycle; public or Workspace Claim entry → Provider selection → relationship → explanation → evidence → application → status, Under Review, Needs Information, supplemental evidence, resubmission, Approved, and Rejected; managed Provider → Overview → Profile → Locations → Courses/Programs → Sessions/开课计划 → Schedule/Occurrences → Capacity/Inventory → View Public Page; multi-Provider switching with pending/needs-information/rejected Claims; and representative mobile entry, portfolio, create/claim, navigation, and switching.

Approval must make a Provider manageable only through the canonical relationship. Pending or needs-information/rejected Claims remain account-level items and never become manageable contexts.

## Heuristic and UX audit

For every major Provider-facing page, ensure account-level versus Provider-level context, selected Provider, active module, and Claim/application context are obvious; the next primary action is clear; empty states are actionable; validation requirements are shown before submit; labels, placeholders, buttons, upload controls, states, and messages use the selected locale; loading settles; errors are recoverable and do not expose raw database text; technical values are hidden from ordinary UX; terminology is consistent; desktop/mobile behavior is usable; and there are no dead links, dead ends, or accidental Auth prompts.

Do not ask users to perform machine work. Hide or translate UUID, slug, source_key, source_run_id, stable codes, RRULE, raw timezone representation, storage path, evidence reservation ID, database enum, membership technical state, owner, active, or raw claim mechanics without removing canonical server/domain fields. Reuse existing Provider Type, taxonomy hierarchy, status-independent options, and standardized location choices through current platform sources; do not add duplicate hardcoded option lists or a new master-data architecture. Client validation may improve immediacy, but server validation remains authoritative.

## Terminology

Use consistent business-facing language. In Simplified Chinese use Provider → 服务机构/机构, Program → 课程, Session → 开课计划 or 班级 based on current semantics (choose one consistently), Occurrence → 日程/上课日期, Inventory → 容量与名额, and Provider Claim → 服务机构认领/认领申请. Do not expose raw Program, Session, Occurrence, Inventory, owner, active, UUID, claim_id, or source_run_id labels in ordinary Provider UI unless intentionally appropriate for the selected English locale.

## Claim and create consolidation

Verify the existing TASK-047/TASK-050 Claim UX. Relationship must be a controlled business choice separate from any explanation. Show minimum lengths and other predictable constraints before submit. Evidence must use the current intentional upload component, showing upload/select action, accepted formats, size/count rules, current state, uploaded files, remove action, and localized errors; never expose storage paths or weaken private evidence security. The primary CTA must say it submits a Claim application, not immediate ownership.

Evaluate creation as a real operator: prioritize business fields, hide system-generated fields, use platform selectors, make grouping/order and initial/current Location clear, explain resulting status, preserve duplicate guidance, and guide likely duplicates to Claim where current logic supports it. Do not build a new onboarding engine.

## Workspace and states

Use the existing TASK-049/048-era Provider Shell. Desktop has coherent persistent navigation; mobile uses the current accessible drawer/navigation. Account-level context must not show Provider-management modules without a manageable Provider. Provider-level context must make the selected Provider obvious.

The Provider IA should group Overview; Organization (Profile, Locations); Courses (Courses, Sessions/开课计划); Operations (Schedule, Capacity); and View Public Page, following current route/UI conventions. Do not add CRM, Leads, Trials, Enrollment, Attendance, Payment, Billing, messaging, or other later-domain menu items.

Every major module has understandable Loading, Success, Empty, and Error states. Empty states explain why the page is empty and offer the next action, such as Add Location, Add Course, Create Session, or provide requested Claim information. Loading must not resemble a frozen page, errors must be recoverable and localized, and fake success data is prohibited. Reuse the current UI system; normalize widths, headings, typography, spacing, forms, selectors, uploads, buttons, badges, lists, skeletons, panels, success feedback, drawers, and mobile spacing without introducing a second design system or unrelated brand redesign.

Authenticated Provider pages must not unexpectedly show Login, Register, or Free Start as if unauthenticated, and public marketing navigation must not displace Provider management navigation during ordinary authenticated operations.

## Authorization and security

Route Provider IDs, query Provider IDs, client context, and selected sidebar context remain untrusted. Every protected read/mutation continues to use trusted server identity and canonical server-side Provider relationship authorization. Preserve Claim applicant versus Provider manager distinction, private Claim evidence, Provider A/B isolation, RLS, and hosted-Supabase prohibition. Do not introduce a global Provider role, ownership system, service-role browser client, client-trusted account identity, secrets, or later-domain data.

## Required acceptance matrix

Deterministic coverage must include anonymous entry; authenticated zero-Provider; one and multiple managed Providers; pending, needs-information, rejected, and approved Claims; creation, platform options, validation, and duplicate guidance; Provider search/select, relationship, explanation, evidence, pending status, information request, resubmission, rejection explanation, and approval-to-management; Overview, Profile, Locations, Courses, Sessions, Schedule, Capacity, and public page; A→B switching, account return, pending Claim exclusion, direct unauthorized access denial; loading, empty, recoverable error, success, desktop, mobile, and back/forward behavior.

## Browser and host validation

Authoritative real-browser validation is required in the local Windows/Podman/WSL/reduced-Supabase environment. Reuse healthy Elumi360 runtime or safely self-heal only Elumi360-owned stale processes. Do not broadly kill Node, kill unknown processes, reconfigure working networking without evidence, expose local secrets, or mutate hosted Supabase. Source tests alone do not prove acceptance; observe the complete critical Provider journeys in the browser.

## Documentation

Create or update `docs/PROVIDER_PORTAL_UX.md` as the durable concise contract for account IA, Provider IA, context switching, Claim versus manageable states, terminology, platform-controlled options, system-generated/internal-field hiding, validation, Claim evidence uploads, loading/empty/error conventions, authenticated entry, and desktop/mobile navigation.

## Acceptance criteria

- AC052-01–06: authenticated entry, zero-state actions, account/Provider context, coherent shell, multi-Provider switching, and Claim-state separation are correct.
- AC052-07–13: create and Claim flows prioritize business inputs, reuse platform data, show predictable validation, provide intentional private evidence upload, and clearly submit an application.
- AC052-14–18: loading/empty/error/success states, terminology, technical-field hiding, and actionable UX are consistent and localized.
- AC052-19–22: Overview/Profile/Locations/Courses/Sessions/Schedule/Capacity/public page are usable and direct unauthorized access/applicant editing remain denied.
- AC052-23–28: desktop/mobile, create, Claim/evidence/status, multi-Provider, and TASK-051 module-settlement regressions pass in deterministic browser coverage.
- AC052-29–31: `docs/PROVIDER_PORTAL_UX.md` is current, no TASK-053/later domain is implemented, and PRE_REVIEW_GATE passes.

## Definition of done

Complete walkthrough and in-scope HIGH/MEDIUM findings are resolved; shell/context, create/Claim, management journey, terminology, platform options, technical-field hiding, and state behavior are coherent; desktop/mobile authenticated E2E, security/regression suites, and accessibility pass; UX documentation is current; PRE_REVIEW_GATE and Worker B approval pass; TASK-052 closes normally; and the Controller stops before TASK-053.

## Out of scope

CRM, Leads, consultation, Trial booking, Registration, Enrollment, Attendance, Payment, Stripe, Billing/subscriptions, receipts, makeup credits, messaging, staff/team redesign, marketing automation, AI Copilot, KYC, generic workflow engines, global Provider roles, ownership redesign, broad master-data redesign, and TASK-053+ business scope. Missing later-domain functionality is recorded as future work only.

## Automation contract

Governance v2; Controller is sole authority; persistent Worker A is Developer/Fixer and Worker B is Independent Reviewer/Closer; PRE_REVIEW_GATE precedes review; mechanical/environment failures consume zero review cycles; Cycle 1 is exhaustive over all Provider critical journeys; candidate/evidence/verdict remain fingerprint-bound; normal review maximum is four; routine local self-healing remains enabled; closure requires explicit Reviewer APPROVE; and no TASK-053 activation is permitted.
