# TASK-046 validation

## Acceptance sweep

| AC          | Status    | Evidence                                                                                                                                                                                                                                                                                      |
| ----------- | --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC046-01–03 | SATISFIED | Provider-focused authentication reaches the canonical account workspace; zero-state exposes Create and Claim actions. Auth browser coverage verifies the safe anonymous redirect and localized mobile workspace. HOST-VERIFIED.                                                               |
| AC046-04–06 | SATISFIED | Creation accepts business fields without a client slug, derives the Provider slug/UUID/actor/timestamps in the server RPC, and optionally creates one canonical default Location atomically. Repository-verified; authenticated browser creation exercised with an initial Location.          |
| AC046-07–10 | SATISFIED | Public claim context remains safe, claimant identity is derived from verified claims, duplicate claim handling remains in the existing unique index/RLS path, and no second auth/ownership/claim model was added. Repository-verified and existing authenticated claim journey HOST-VERIFIED. |

## Validation evidence

- REPOSITORY-VERIFIED: `npm run db:reset`
- REPOSITORY-VERIFIED: `npm run db:lint` — no schema errors.
- REPOSITORY-VERIFIED: `npm run db:types`; generated database types remain consistent.
- REPOSITORY-VERIFIED: `npm run typecheck`
- REPOSITORY-VERIFIED: focused provider payload tests — 13 tests passed.
- REPOSITORY-VERIFIED: `git diff --check`
- REPOSITORY-VERIFIED: Provider portal, provider claims, and locations RLS
  regression scripts completed successfully.
- HOST-VERIFIED: authenticated related E2E — 9 passed, including business-only
  Provider creation with an initial Location, mobile Chinese UI, anonymous
  workspace redirect, and claim/membership journeys.
- HOST-VERIFIED: public E2E — 17 passed.

## Review gate

- PRE_REVIEW_GATE: UNVERIFIED until the deterministic controller runs the final
  candidate-bound gate.
- Independent review and approval: UNVERIFIED; Worker A does not perform it.
