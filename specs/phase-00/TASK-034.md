# TASK-034 — Inventory & Capacity Foundation

Status: PLANNED. Depends on TASK-033 CLOSED.

## Objective and boundaries

Introduce the smallest durable Inventory layer attached to Occurrence for
truthful capacity and availability foundations. Inventory may support future
capacity, held/reserved/confirmed counts, and remaining availability, but must
not invent booking semantics before their owning task.

Use database-owned invariants and transactional, concurrency-safe mutations.
Public availability may appear only when backed by real Inventory data. Do not
implement Registration, Payment, Attendance, Trial, Family, or TASK-035.

## Required scope

- migration/schema, Occurrence relationship, bounded capacity/count fields,
  nonnegative and consistency constraints, indexes, grants/RLS, and generated
  types;
- transactional concurrency-safe mutation boundary with explicit outcome/audit
  paths and deterministic conflict behavior;
- Provider/Admin operations through existing verified identity and membership /
  platform-role boundaries;
- truthful public availability projection only where real Inventory supports it;
- typed server operations, validation, EN/ZH, accessibility/mobile states,
  repository tests, authoritative host/RLS validation, browser E2E, and
  migration reset/lint/type evidence.

Do not calculate remaining capacity from demo fixtures or UI-only signals. Do
not create reservation, booking, payment, enrollment, or attendance workflows.
Record unresolved hold/reservation semantics as `TODO-BUSINESS-RULE`.

## Acceptance criteria

1. Inventory belongs to a valid Occurrence and has database-enforced bounds.
2. Capacity/count mutation is transactional and concurrency-safe under tests.
3. Remaining availability is derived only from real persisted Inventory data.
4. Unauthorized, invalid, conflicting, failed, and exceptional outcomes are
   covered by RLS/security and audit tests.
5. Public availability is truthful and does not imply booking or registration.
6. Required bilingual, accessibility, mobile, E2E, host, and repository gates
   are evidenced before PRE_REVIEW_GATE.

## Definition of done and Reviewer focus

Complete implementation, generated types, concurrency tests, validation
evidence, docs, and PRE_REVIEW_GATE before Reviewer. Closure requires APPROVE
and approved-candidate verification. Review transactional invariants,
concurrency, count bounds, public truthfulness, authorization, audit, and
scope leaks.

## Automation Contract (Automation Governance v2)

- Review budget: 4 normal cycles; Reviewer APPROVE required.
- PRE_REVIEW_GATE and candidate-bound evidence: required.
- Routine Local Environment Self-Healing and Worker Execution Continuity:
  inherited and enabled.
- DB reset, DB lint, generated DB types, RLS/security, authoritative host,
  browser E2E, mobile, and EN/ZH validation: required.
- Final authorized wave task; controller stops before TASK-035.
