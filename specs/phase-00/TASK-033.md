# TASK-033 — Occurrence Foundation

Status: PLANNED. Depends on TASK-032 CLOSED.

## Objective and boundaries

Introduce Occurrence as the actual dated/time-specific event layer belonging to
a Session. Occurrence must remain distinct from Session recurrence definition,
Inventory/capacity, Registration, and Attendance.

Use the completed Program → Session architecture and existing Provider,
Location, authorization, lifecycle, audit, RLS, and discovery boundaries. The
smallest durable model should support start/end timestamp semantics, timezone,
location resolution, cancellation/status, and generated versus exceptional
occurrence provenance where required. Record unresolved schedule-exception or
timezone policy as `TODO-BUSINESS-RULE`.

## Required scope

- migration, constraints, indexes, generated types, grants/RLS, and
  concurrency-safe lifecycle/audit behavior;
- deterministic, bounded, idempotent occurrence generation or expansion only
  where the approved Session design requires it;
- Provider authorization and Admin inspection through existing boundaries;
- truthful public/calendar representation only where current product scope
  justifies it;
- typed server operations, validation, EN/ZH, accessibility/mobile states,
  repository tests, authoritative host/RLS validation, browser E2E, and
  migration reset/lint/type evidence.

Do not implement Inventory, capacity, remaining availability, Registration,
Payment, Attendance, Trial, or Family workflows. Do not permit uncontrolled
infinite recurrence expansion.

## Acceptance criteria

1. Occurrence belongs to a valid Session and preserves Provider/Location
   authorization boundaries.
2. Timestamps and timezone behavior are explicit, bounded, and tested.
3. Cancellation/status and generated/exceptional provenance are durable where
   required, with deterministic idempotency for expansion.
4. RLS, grants, lifecycle, optimistic concurrency, audit outcomes, and failure
   states are validated.
5. Public surfaces never imply capacity, booking, attendance, or payment.
6. Required bilingual, accessibility, mobile, E2E, host, and repository gates
   are evidenced before PRE_REVIEW_GATE.

## Definition of done and Reviewer focus

Complete implementation, generated types, tests, evidence, docs, and
PRE_REVIEW_GATE before Reviewer. Closure requires APPROVE and approved-candidate
verification. Review time semantics, timezone, bounded generation,
idempotency, exceptions, RLS, concurrency, and scope separation.

## Automation Contract (Automation Governance v2)

- Review budget: 4 normal cycles; Reviewer APPROVE required.
- PRE_REVIEW_GATE and candidate-bound evidence: required.
- Routine Local Environment Self-Healing and Worker Execution Continuity:
  inherited and enabled.
- DB reset, DB lint, generated DB types, RLS/security, authoritative host,
  browser E2E, mobile, and EN/ZH validation: required.
- Wave boundary: TASK-034 is final; stop before TASK-035.
