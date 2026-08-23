# TASK-033 Validation Evidence

Evidence is candidate-bound by the deterministic controller and uses only the
approved repository evidence labels.

## Repository-verified

- Occurrence migration, generated database types, typed server boundary,
  Server Actions, Provider UI, Admin inspection, and public dated-event
  representation are present.
- Occurrences use explicit `timestamptz` start/end values derived from
  wall-clock inputs plus their IANA timezone, validated timezone names, bounded
  `datetime-local` grammar (offset-bearing values are rejected), bounded
  lifecycle/provenance, optimistic concurrency, and a composite Session/Location
  relationship. Local times in DST gaps or overlaps are currently rejected;
  this remains a `TODO-BUSINESS-RULE` pending product disambiguation policy.
- Expansion is bounded by Session recurrence and uses deterministic unique
  generation keys with idempotent insertion. Schedule/timezone policy remains
  explicit in the operation inputs; unresolved product policy is not inferred.
- `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm test`, and
  `npm run build` are repository gates.

## HOST-VERIFIED

- `npm run db:reset`, `npm run db:types`, and `npm run db:lint`.
- `npm run test:occurrences:rls` covers provider membership denial, invalid
  timezone rejection, non-host/DST wall-clock conversion, bounded expansion,
  idempotent retry, invalid-outcome audit recording, public projection metadata
  suppression, offset-input rejection, and failure paths. Spring-forward gap
  and fall-back overlap rejection are also covered for both manual and bounded
  generated expansion paths.
- Sibling governance RLS checks for Programs, Locations, Provider Imports,
  Provider Claims, Provider Memberships, and Sessions pass after the new
  migration.
- `npm run test:e2e:auth -- --grep "bounded Session"` covers the Provider
  workflow through Session creation; the occurrence browser workflow is
  included in the same auth test.

## Scope boundary

TASK-033 does not implement Inventory, capacity, availability, Registration,
Payment, Attendance, Trial, or Family workflows.
