# TASK-031 — Program Foundation

Status: PLANNED. Depends on TASK-027 through TASK-030 CLOSED.

## Objective and binding decisions

Introduce Provider → Location → Program. A Program is a stable descriptive
activity/course/service offering, not a cohort, Session, calendar occurrence,
Inventory, enrollment, or payment. Preserve Program → Session → Occurrence →
Inventory for the future.

Use a durable Program identity and Provider FK, public title, EN/ZH content,
short/full description, canonical TASK-027 Activity Category, age/audience
range only when supported by real data, durable skill/level where useful,
supported public media, draft/active/published lifecycle, and Location
association. Do not add term dates, weekly schedules, occurrence times, seats,
availability, or enrollment state.

Choose the smallest durable Program↔Location relation after inspecting actual
Location use; use a join if a Program genuinely supports multiple Locations,
without inventing recurrence/inventory structures. Record unresolved policy as
`TODO-BUSINESS-RULE`.

## Scope and out of scope

Scope: migration, typed Program module, Provider-authorized create/edit,
canonical taxonomy assignment, Location association, publication lifecycle,
public preview/representation, Provider detail Programs, and real Program-
backed discovery where ready. Include Admin inspection, RLS/grants,
validation/audit, mobile, EN/ZH, accessibility, states, and E2E.

Out of scope: Family schema, children, favorites, trials, Session, Occurrence,
Inventory, registration, enrollment, payment, attendance, CRM, students,
reviews, messaging, billing, seats, dates/times, availability, and fake UI.

## Schema, authorization, routes, and public truthfulness

Use new migrations and regenerated types. Enforce Provider ownership, active
canonical category references, bounded content, stable slug/identity, valid
lifecycle/media, and same-Provider Location associations. Zero Locations may
be valid for online/service-area Programs. Public reads expose published
Programs and permitted active Locations only; drafts are private.

All mutations derive identity through verified `auth.getClaims()` and existing
Provider membership. Client Provider IDs are checked, not trusted. Admin uses
the existing platform boundary; no global Provider role or service-role client.

Provider portal exposes real create/edit/taxonomy/Location/publish/preview.
Admin inspects real records. Provider detail may show Programs. `/discover`
may switch its TASK-029 discovery contract to published Programs, but never
shows fake cards or Session-level signals. Public copy omits schedule, seats,
availability, registration, trial, and payment claims.

## Tests, acceptance, DoD, and Reviewer focus

Cover create/edit/publication, authorization, multiple users/Providers,
taxonomy reuse/retired-category rejection, same-Provider Location checks,
zero-Location support, draft privacy, discoverability, deterministic results,
concurrency, bilingual/mobile/accessibility, and Provider/Admin/public E2E.
Run repository gates, migration reset/lint/types, and authoritative Windows
host/RLS checks. Closure requires real Program discovery, no Session/Inventory
pretense, docs/evidence, and Reviewer `APPROVE`. Review hierarchy integrity,
taxonomy/Location reuse, membership authorization, lifecycle, privacy, and
scope. Do not duplicate prior module boundaries or add future-domain fields.

## Automation Contract (Automation Governance v2)

- Governance version: 2
- Maximum normal Independent Review cycles: 4
- Authoritative host validation required: YES
- DB reset required: YES
- DB lint required: YES
- Generated DB type regeneration required: YES
- RLS/security validation required: YES
- Browser E2E required: YES
- Mobile validation required: YES
- EN/ZH validation required: YES
- Required PRE_REVIEW_GATE: YES, with candidate-bound evidence
- Reviewer APPROVE required for closure: YES
- Wave stop boundary: STOP before TASK-032
