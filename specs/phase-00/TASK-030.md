# TASK-030 — Location Foundation

Status: PLANNED. Depends on TASK-027, TASK-028, and TASK-029 CLOSED.

## Objective and binding model

Introduce the first real Location domain: Provider → Location. A Location is a
real place where activities may later be delivered. A Provider contact/listing
address is not automatically a Location. Providers may have zero, one, or many;
online, mobile/in-home, and service-area Providers may have none.

Use the smallest durable model: Provider FK, UUID identity, public display
name, structured address lines, city, region/province, postal code, country,
optional coordinates only after product/privacy review, genuinely local public
contact/notes only where justified, active lifecycle, sort/default behavior,
and timestamps. Do not add schedule, capacity, Session, Occurrence, or
Inventory fields.

## Scope and conservative migration

Scope: migration, typed Location module, Provider-authorized CRUD, Admin
inspection/management, Provider portal Locations section, public Provider
detail display of active Locations, validation, RLS/grants, audit, mobile,
EN/ZH, accessibility, and E2E.

Existing Provider address fields remain Provider contact/listing data. Create a
Location from old data only when a separate source proves it is an activity
place; otherwise retain the old fields and provide an explicit Admin path.
Never auto-create Locations from every Provider address. Unresolved source
classification is `TODO-BUSINESS-RULE`.

## Database, authorization, and UX requirements

Use new migrations and regenerated types. Enforce Provider FK, bounded/valid
fields, coordinate bounds if used, lifecycle/default/sort invariants, and
updated-at behavior. Derive ownership through verified `auth.getClaims()` and
active Provider membership; never trust client provider_id. Existing Admin
role remains database-owned. Public reads expose active Locations only;
private/inactive management data is restricted to authorized members/Admins.
Test cross-Provider and claimant isolation, grants, RLS, and no service-role
client.

Provider portal offers real create/edit/activate/deactivate/preview. Admin
gets real inspection. Public Provider detail handles zero Locations truthfully.
Use semantic accessible forms, mobile layout, EN/Simplified Chinese, and
loading/empty/error states. Add no Program/Session UI.

## Tests, acceptance, DoD, and Reviewer focus

Test schema, RLS/grants, membership authorization, Admin access, lifecycle,
default/sort behavior, conservative migration, public visibility, validation,
concurrency, bilingual/mobile/accessibility, and Provider/Admin/public E2E.
Run repository gates, migration reset/lint/types, and authoritative host
checks. Closure requires docs/evidence and Reviewer `APPROVE`. Review address-vs
Location separation, identity, privacy, migration safety, and scope.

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
