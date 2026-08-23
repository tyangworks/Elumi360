# TASK-032 — Session Foundation

Status: PLANNED. Depends on TASK-027 through TASK-031 CLOSED.

## Objective and boundaries

Introduce the first durable Session layer between Program and future
Occurrence. A Session is a schedulable offering, cohort, or term of a Program;
it is not an individual calendar occurrence, inventory, registration, payment,
attendance, or Family-OS workflow.

The implementation must inspect the existing Program, Location, Provider
membership, taxonomy, lifecycle, audit, RLS, and discovery boundaries before
choosing the smallest durable model. A Session may reference one Program and
an applicable Location relationship where the existing product semantics
support it. Do not duplicate Program identity or create capacity fields owned
by TASK-034. Record unresolved schedule/term policy as `TODO-BUSINESS-RULE`.

## Required scope

- new migration with durable Session identity, Program FK, lifecycle/publication
  constraints, and only the minimum term/start/end or recurrence-definition
  fields required for future Occurrence generation;
- Provider-member authorization derived from verified claims and existing
  relational membership; Admin visibility through the existing platform role;
- least-privilege grants/RLS, audit/outcome paths, optimistic concurrency, and
  generated database types;
- typed server boundary, Server Actions/APIs, Provider create/edit/preview,
  Admin inspection where justified, and truthful public representation only;
- EN/ZH, accessible/mobile states, repository tests, authoritative host/RLS
  validation, browser E2E, and migration reset/lint/type evidence.

Do not implement Occurrence generation, Inventory/capacity, Registration,
Payment, Attendance, Trial, or Family functionality. Do not publish schedule
or availability claims without real Session data.

## Acceptance criteria

1. Session identity and Program relationship are database-owned and bounded.
2. Provider authorization reuses existing membership and same-provider rules.
3. Draft/private and published/public visibility are truthful and RLS-backed.
4. Lifecycle, concurrency, invalid input, authorization, and audit outcomes are
   tested, including failure and exception paths.
5. Any recurrence definition is bounded and does not generate infinite events.
6. Provider/Admin/public UI does not imply Occurrence, capacity, booking, or
   payment semantics.
7. Required bilingual, accessibility, mobile, E2E, host, and repository gates
   are evidenced before PRE_REVIEW_GATE.

## Definition of done and Reviewer focus

Implementation, generated types, tests, validation evidence, and docs are
complete; PRE_REVIEW_GATE passes; Reviewer APPROVE is recorded; closure uses
the approved candidate lock and a separate implementation/PROJECT_STATE
workflow. Review schema ownership, schedule semantics, membership/RLS,
publication truthfulness, bounded recurrence, concurrency, and scope leaks.

## Automation Contract (Automation Governance v2)

- Review budget: 4 normal cycles; Reviewer APPROVE required.
- PRE_REVIEW_GATE and candidate-bound evidence: required.
- Routine Local Environment Self-Healing: inherited and enabled.
- Worker Execution Continuity: inherited and enabled.
- DB reset, DB lint, generated DB types, RLS/security, authoritative host,
  browser E2E, mobile, and EN/ZH validation: required.
- Wave boundary: TASK-034 is final; stop before TASK-035.
