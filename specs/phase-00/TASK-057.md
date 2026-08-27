# TASK-057 — Provider Management UX Rebuild

Status: AUTHORIZED, sequentially after TASK-056 closure.

## Objective

Turn the existing Provider management modules into a coherent operator-facing
experience without adding business domains.

## Scope

Own Overview, Profile, Locations, Courses (Program), Sessions, Schedule
(Occurrence), and Capacity (Inventory). New Providers show useful setup next
actions; established Providers show truthful current-domain summaries only.
Use controlled Provider type and taxonomy data. Hide technical identifiers and
raw recurrence/timezone internals behind human controls. Preserve timezone/DST,
inventory/concurrency, RLS, Provider A/B isolation, and server authorization.
Every visible sidebar item must be clicked in a deterministic matrix and reach
its route heading plus SUCCESS, EMPTY, or recoverable ERROR without indefinite
loading. Use consistent terminology and no raw database errors.

## Evidence and acceptance

Deterministic desktop/mobile evidence covers new/established/multiple/empty/
unauthorized/back-forward states. AC057-01 through AC057-19 require useful
modules, terminology and field boundaries, controlled data, real navigation,
settling states, security/timezone/inventory regressions, Golden Journey
segments, all four gates, PRE_REVIEW_GATE, and Reviewer APPROVE.

## Out of scope

Enrollment, attendance, payments, CRM, messaging, staffing, new schema/roles,
and TASK-058+ functionality except in-scope regression fixes.
