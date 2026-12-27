# TASK-050 — Provider Onboarding, Create & Claim UX Redesign

Status: AUTHORIZED in the TASK-049→TASK-052 wave. Depends on TASK-049 CLOSED; hard stop before TASK-053.

## Binding contract

Before form implementation, inventory platform-owned Provider Types, canonical taxonomy categories and hierarchy, locale-supported option sets, and standardized location/address options already implemented. Reuse those server/platform-owned lists through selectors or autocomplete; never create duplicate client option lists. Provider Type and Activity Category reuse the canonical taxonomy.

Create uses a simple staged or clearly grouped form with ordinary business inputs and the canonical Provider + Location contract. UUID, slug, source_key, source_run_id, stable taxonomy codes, timestamps, owner, and other technical identifiers remain system-generated and are never ordinary inputs.

Claim uses a controlled relationship selector with Owner/Founder, Manager, Employee, Authorized Representative, and Other (plus separate explanation when needed). Show requirements before submit, including a localized minimum-length requirement when applicable. All validation copy follows the selected locale. Evidence uses a product upload component with visible select/upload control, optional supported drag/drop, allowed formats, maximum size, file count, progress/state, remove action, and localized errors. Preserve TASK-047 private evidence storage/RLS/security. Success clearly says the submission is an APPLICATION, not instant ownership.

Preserve trusted server identity, duplicate-claim behavior, Provider A/B isolation, current Provider/Location and claim contracts, and all existing authorization boundaries.

## Acceptance criteria

- AC050-01–03: platform-owned options are inventoried and reused without duplicate client lists; create accepts business fields only.
- AC050-04–06: create generates technical fields and preserves canonical Provider + Location behavior.
- AC050-07–10: claim relationship, explanation, requirements, selected-locale validation, and application wording are clear before/after submit.
- AC050-11–13: private evidence upload UX enforces format/size/count/state/removal/error behavior without weakening storage/RLS; duplicate and A/B security regressions pass.

## Gates and scope

Require format/lint/typecheck/build/unit/integration, authoritative host, RLS/security/private Storage, browser/mobile, EN/ZH, accessibility, and diff gates. No Auth rebuild, duplicate taxonomy/options, new ownership model, staff/team redesign, CRM, Trial, Booking, Registration, Enrollment, Attendance, Payments, Stripe, Billing, messaging, marketing automation, AI Copilot, or TASK-053+.

## Automation Contract

Governance v2; four normal Reviewer cycles; Worker B approval mandatory; wave stop before TASK-053; any schema change requires migration→local reset→DB lint→generated types and evidence.
