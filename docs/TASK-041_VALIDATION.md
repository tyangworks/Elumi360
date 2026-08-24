# TASK-041 Validation

## Acceptance-criteria sweep

- Provider entry: anonymous visitors use the existing sanitized sign-in
  destination; authenticated users without memberships retain the create and
  existing-Provider claim entry; authorized members land on the Provider
  workspace.
- Create and claim: existing Provider public pages preserve the Provider ID
  in claim CTAs, while `/provider` offers understandable create and browse-to-
  claim paths without accepting client identity or redesigning membership.
- Existing authorization: Provider claims, approval activation, Provider
  portal membership checks, and A/B isolation remain relational/server-side.
- Product quality: Provider shell navigation remains distinct from Admin and
  consumer Marketplace navigation; the current browser coverage includes
  mobile and Chinese UI.
- Scope: no claim V2, staff redesign, CRM, enrollment, payment, billing, or
  later-task functionality was added.

## Validation evidence

- REPOSITORY-VERIFIED: strict typecheck, full unit suite (61 files / 231
  tests), formatting, lint, and production build after the onboarding
  implementation.
- HOST-VERIFIED: local database reset, schema lint, regenerated database
  types, Provider claims RLS, Provider portal RLS, and Provider memberships RLS
  passed. Focused authenticated Provider onboarding/management browser coverage
  passed 8 tests and the public browser regression suite passed 17 tests.
- UNVERIFIED: none; the deterministic PRE_REVIEW_GATE passed for the current
  candidate.

## Failure-first notes

- Malformed Provider profile input remains rejected with localized feedback.
- Duplicate pending claims remain rejected by the existing unique pending-claim
  boundary and are covered by the server regression tests.
- Approved claim activation remains covered by the existing admin approval E2E
  and relational membership RLS boundary.

## Deterministic gate

`PRE_REVIEW_GATE_PASSED: TASK-041`
