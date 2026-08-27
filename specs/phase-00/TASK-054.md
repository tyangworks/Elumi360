# TASK-054 — Provider Product Blueprint & UX Acceptance Contract

Status: AUTHORIZED after TASK-053 closure. Planning and contract task only.

## Objective

Freeze the existing Provider Portal information architecture, page contracts,
terminology, Golden Journeys, runtime identity, and product acceptance gates
before further Provider UI implementation.

## Scope and invariants

- Reuse Auth, profiles, Provider relationships/claims/evidence, Provider,
  Location, Program, Session, Occurrence, Inventory, Taxonomy, routing, UI,
  RLS, and server authorization already in the repository.
- Account IA is always available: My Providers, Create Provider, Claim
  Provider, Claim Applications, Account, including zero manageable Providers.
- Manageable Provider IA is Overview; Organization (Profile, Locations);
  Courses (Courses, Sessions); Operations (Schedule, Capacity); Public Page.
- Pending, needs-information, and rejected Claims never grant management.
- Provider-facing forms reuse platform-controlled values and hide UUIDs, slugs,
  source/provenance IDs, internal taxonomy codes, membership/evidence/storage
  IDs, raw recurrence rules, raw timestamps, and raw enum values.
- Canonical Chinese terms: 服务机构/机构, 课程, 开课计划, 日程/上课日期,
  容量与名额, 服务机构认领/认领申请.
- No schema, RLS, ownership, role, or later-domain change.

## Deliverables

Create/update `docs/PROVIDER_PRODUCT_BLUEPRINT.md`,
`docs/PROVIDER_PORTAL_UX.md`, and `docs/PRODUCT_ACCEPTANCE_GATES.md`.
Define every current Provider-facing route equivalent with user/context,
purpose, actions, data, controlled/system fields, loading/empty/error/success/
unauthorized states, desktop/mobile behavior, and navigation state. Define
GJ-1 create, GJ-2 existing Provider entry, GJ-3 Claim, GJ-4 management, and
GJ-5 multi-Provider journeys. Add a safe development/E2E runtime identity
mechanism that exposes repository/candidate, port, and environment without
secrets and can distinguish stale 3000/3100 servers.

## Acceptance

AC054-01 through AC054-15: complete blueprint, fixed account/Provider IA,
zero/one/multiple behavior, Claim/manager distinction, state contracts,
controlled-input and technical-field rules, responsive contract, Golden
Journeys, usable runtime identity, durable four-gate governance, no TASK-055
implementation, PRE_REVIEW_GATE PASS, and Reviewer APPROVE.

## Out of scope

CRM, leads, consultation, booking, registration, enrollment, attendance,
payments, billing, messaging, staff redesign, KYC, new roles/ownership,
Admin redesign, and TASK-059+.
