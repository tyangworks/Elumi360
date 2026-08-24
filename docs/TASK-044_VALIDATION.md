# TASK-044 validation evidence

Evidence is candidate-bound and uses only the repository evidence labels
defined by Automation Governance v2.

## Acceptance sweep

| Area                                                                                                        | Status              | Evidence                                                                                                          |
| ----------------------------------------------------------------------------------------------------------- | ------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Provider occurrence schedule/list is visible by Session and remains Provider-scoped                         | REPOSITORY-VERIFIED | `src/modules/occurrences/components/occurrence-manager.tsx`; Provider route composition                           |
| Supported occurrence time, timezone, Location, edit, and cancellation operations are exposed                | HOST-VERIFIED       | Provider browser workflow; `npm run test:occurrences:rls`                                                         |
| Occurrence optimistic conflicts, DST/timezone validation, audit, and public visibility remain intact        | HOST-VERIFIED       | `npm run test:occurrences:rls`; public Provider projection                                                        |
| Capacity is an operator business input while held/reserved/confirmed counters are not editable              | HOST-VERIFIED       | `20260917000000_task044_operator_inventory_boundary.sql`; `npm run test:inventory:rls`; Provider browser workflow |
| Inventory capacity invariants and optimistic concurrency remain enforced                                    | HOST-VERIFIED       | `npm run test:inventory:rls`                                                                                      |
| Provider A/B isolation and direct counter mutation rejection                                                | HOST-VERIFIED       | `npm run test:occurrences:rls`; `npm run test:inventory:rls`                                                      |
| Public Page reflects current occurrence and supported capacity projection without enrollment/booking claims | HOST-VERIFIED       | `npm run test:e2e`; public Provider projection and inventory RPC                                                  |
| Mobile, accessibility, loading/error/recovery, and EN/ZH surfaces                                           | HOST-VERIFIED       | Authenticated Provider browser suite and localized UI branches                                                    |
| Required independent review                                                                                 | UNVERIFIED          | Worker A does not perform Independent Review                                                                      |

## Repository validation

- REPOSITORY-VERIFIED: `npm run format:check`
- REPOSITORY-VERIFIED: `npm run lint`
- REPOSITORY-VERIFIED: `npm run typecheck`
- REPOSITORY-VERIFIED: `npm test`
- REPOSITORY-VERIFIED: `npm run build`

## Authoritative host validation

- HOST-VERIFIED: `npm run db:reset`
- HOST-VERIFIED: `npm run db:lint`
- HOST-VERIFIED: `npm run db:types`
- HOST-VERIFIED: `npm run test:programs:rls`
- HOST-VERIFIED: `npm run test:sessions:rls`
- HOST-VERIFIED: `npm run test:occurrences:rls`
- HOST-VERIFIED: `npm run test:inventory:rls`
- HOST-VERIFIED: authenticated Provider browser suite (9 tests)
- HOST-VERIFIED: `npm run test:e2e` (17 public/mobile/product tests)

No secrets or private authentication values are included in this document.
