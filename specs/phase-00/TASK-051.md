# TASK-051 — Provider Management Module Reliability & Data Access Hardening

Status: AUTHORIZED in the TASK-049→TASK-052 wave. Depends on TASK-050 CLOSED; hard stop before TASK-053.

## Objective

Diagnose and eliminate reliability/runtime failures in the existing Provider management modules. An authorized Provider user must be able to navigate Locations, Programs/课程, Sessions/开课计划, Occurrences/日程, and Inventory/容量与名额 and reach deterministic SUCCESS, EMPTY, or recoverable ERROR states. No major module may remain indefinitely pending or hung. This is a runtime/data-access task, not a cosmetic redesign.

## Dependencies and architectural baseline

Use the implementations completed through TASK-050: account workspace, Provider management context and relational authorization, Profile, Location, Program, Session, Occurrence, Inventory, current Portal shell/navigation, taxonomy integration, Supabase/RLS contracts, and existing loading/empty/error primitives. Preserve the Modular Monolith and the hierarchy Provider → Location → Program → Session → Occurrence → Inventory. Do not create replacement domains such as `locations_v2`, `programs_v2`, `sessions_v2`, or `provider_dashboard_v2`; do not redesign these business domains.

## Binding Runtime Investigation Gate

Before implementing fixes, inspect every affected module in the actual local browser/runtime and record, for each: route; layout/page; Server Component/data loader; Server Action/API; Supabase query chain; tables/views/functions; RLS policies; joins; loading and error boundaries; browser/network behavior; server error/log evidence; request duration; and deterministic fixture.

Classify proven causes rather than guessing: query hang, invalid relation, incorrect join, RLS denial/recursion, N+1, serial waterfall, oversized projection, hash-navigation architecture, hydration/client state, missing loading/error handling, stale cache, invalid fixture, index deficiency, or another evidenced cause. Record the investigation and root cause(s) in the TASK-051 validation/review evidence using current conventions.

## Binding architecture and query decisions

Inspect whether current navigation is one large page with sections such as `#locations`, `#programs`, `#sessions`, `#occurrences`, and `#inventory`. If it is proven to fetch/render unrelated modules together or materially cause the failures, isolate modules with current App Router route segments/pages, preserving safe URLs, redirects, and backward compatibility where appropriate. Do not migrate URLs for aesthetics alone.

Each major module has an independent loading boundary appropriate to the current architecture. Locations must not require the whole Program→Session→Occurrence→Inventory tree, and Capacity must not require unrelated modules. Inspect projections and remove unnecessary broad relation trees or unrestricted `select *`; avoid serial waterfalls and run independent safe queries concurrently where appropriate. Do not introduce a generalized data-access framework.

Do not add indexes pre-emptively. An index/schema migration requires slow-query/query-plan evidence showing a missing indexed relation/filter or measurable repeated scan/problem. If needed, follow migration → local DB reset → DB lint → regenerate DB types → typecheck/tests → migration/generated-type review. Never manually edit generated database types.

## Authorization and state contract

URL, route/query Provider IDs, context switchers, and client state never grant access. Every protected read and mutation resolves trusted server Auth identity and rechecks the canonical relational Provider relationship. Preserve RLS, Provider A/B isolation, and all existing security boundaries; never use a browser service-role client or weaken RLS to fix loading.

Every major module must intentionally transition LOADING → SUCCESS, EMPTY, or recoverable ERROR. Errors must be understandable, localized, avoid raw Supabase/database text, and provide retry/navigation where appropriate. Do not extend extreme test timeouts to conceal hangs. Reuse the existing UI system and loading/error primitives. TASK-052-wide visual/copy consolidation is out of scope except reliability states required here.

## Module coverage

Verify Provider-scoped queries, relationships, authorization, loading/error behavior, and zero/one/multiple fixtures for Locations; taxonomy, Location relationships, ordering/pagination where implemented for Programs; Provider/Program scoping, Location, timezone and recurrence projections for Sessions; bounded date ranges, timezone/DST behavior, occurrence expansion/current stored model, and no unbounded recurrence fetch for Occurrences/Schedule; and Provider/Session/Occurrence scope, capacity semantics, bounded aggregates, and no N+1 across occurrences for Inventory/Capacity. Preserve TASK-033 timezone/DST and TASK-034 inventory/concurrency invariants. Do not invent Enrollment counts.

Cover affected Overview/Profile loading, Provider context navigation, and public-preview transitions only where module routing changes require it.

## Responsive and deterministic validation

Add or update deterministic coverage for each major module: authorized Provider; unauthorized Provider; nonexistent Provider; Provider switch then module navigation; zero/one/multiple Locations and Programs; zero/populated timezone-aware Sessions; bounded zero/populated Occurrences with DST regression; empty/populated Inventory with existing concurrency/invariant regression; mobile; browser back/forward; and safe context switching.

Authoritative local browser validation must exercise:

`Provider Workspace → managed Provider → Overview → Profile → Locations → Programs → Sessions → Schedule → Capacity → View Public Page`

Every navigation must settle. Also test mobile navigation, back/forward, direct unauthorized Provider URLs, and nonexistent Providers. TypeScript alone is not evidence that a browser hang is fixed.

## Acceptance criteria

- AC051-01: Runtime Investigation Gate proves and documents actual failure cause(s) across all affected modules.
- AC051-02–06: Locations, Programs, Sessions, Occurrences/Schedule, and Inventory/Capacity each settle to SUCCESS, EMPTY, or recoverable ERROR without indefinite loading.
- AC051-07–08: unrelated modules are not unnecessarily required; hash-page isolation is applied only when proven causal and preserves safe navigation.
- AC051-09–10: no speculative index is added; any required migration follows the canonical DB flow.
- AC051-11–14: Provider A cannot access Provider B by route/context changes; nonexistent/zero-record/error states are intentional and safe.
- AC051-15–16: TASK-033 timezone/DST and TASK-034 inventory/concurrency regressions pass.
- AC051-17–20: desktop/mobile runtime E2E, back/forward, module navigation, and Provider switching pass.
- AC051-21: PRE_REVIEW_GATE passes with candidate-bound runtime/host evidence.
- AC051-22: no TASK-052 product-experience consolidation work is implemented prematurely.

## Security checklist

Before READY_FOR_REVIEW verify no client-side authorization, RLS bypass, service-role browser/application client, trusted client identity, secret/log leakage, hosted Supabase mutation, later-domain logic, or fabricated Enrollment/Payment/Attendance data. Provider A/B protected reads and writes remain isolated.

## Documentation

Record proven root causes, affected modules, architectural fixes, query/index changes, and runtime validation in the TASK-051 validation/review evidence. Update existing Provider technical/UX documentation only where route/module boundaries change; do not duplicate the architecture document.

## Definition of done

TASK-051 is complete only when root causes are proven, required fixes are implemented, all major modules settle reliably, server-side authorization remains intact, evidence-based data-access corrections are validated, any DB changes use the canonical migration flow, desktop/mobile runtime E2E and invariant regressions pass, PRE_REVIEW_GATE passes, Worker B independently approves the finalized candidate, and closure rolls into a fresh TASK-052 baseline. TASK-052 starts only after TASK-051 is CLOSED; TASK-053 remains unauthorized.

## Out of scope

No Provider Portal global visual redesign, broad onboarding redesign, new taxonomy architecture, Leads/CRM, Trial, Booking, Registration, Enrollment, Attendance, Payments, Stripe, Billing, messaging, staff/team redesign, AI Copilot, generalized caching/data framework, generalized analytics platform, or TASK-052 acceptance consolidation work except direct regression prevention.

## Automation contract

Governance v2; current persistent Worker A/B contracts remain authoritative; Controller owns authorization; current task baseline and candidate/evidence metadata remain task-scoped; PRE_REVIEW_GATE precedes review; mechanical failures consume zero review cycles; runtime/host evidence is required before review; normal review maximum is four cycles; Cycle 1 must exhaustively review the complete Provider data-access invariant family; routine local self-healing remains enabled; closure requires explicit Reviewer APPROVE; and the wave stops before TASK-053.
