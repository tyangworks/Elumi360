# TASK-048 validation

## Acceptance-criteria sweep

- AC048-01: SATISFIED — the account workspace lists every currently managed
  Provider returned by the database-owned management relationship.
- AC048-02: SATISFIED — pending, needs-information, and rejected claim cards
  remain visible in the account claim portfolio but are not selector options.
- AC048-03: SATISFIED — selecting a Provider is resolved from the verified,
  server-authorized management list; unknown or cross-Provider query values
  render the not-found boundary and are never used for reads or mutations.
- AC048-04: SATISFIED — the All Providers workspace returns to account-level
  actions, while the selected Provider dashboard retains real Location,
  Program, Session, and lifecycle counts.
- AC048-05: SATISFIED — Provider navigation and context switching preserve
  public preview, account access, and the existing Provider domain routes.
- AC048-06: SATISFIED — Provider mutations continue through existing
  membership-authorized server RPCs and domain server paths; no client-provided
  Provider identity is trusted.
- AC048-07–12: SATISFIED — responsive account/provider navigation, actionable
  empty/new-provider guidance, accessible native selection controls, and
  English, Simplified Chinese, and French message coverage are present.

## Evidence

- REPOSITORY-VERIFIED: `npm test` completed with 62 test files and 238 tests
  passing after the context-switcher regression test was added.
- REPOSITORY-VERIFIED: `npm run typecheck`, `npm run build`, Prettier, and
  `git diff --check` completed for the current candidate.
- HOST-VERIFIED: authenticated Provider portal E2E covered creating two
  managed Providers, the All Providers workspace, selector switching, and
  unauthorized Provider context rendering the not-found boundary.
- HOST-VERIFIED: existing authenticated Provider management/portal E2E passed,
  including mobile navigation, Chinese UI, public preview, Location, Program,
  Session, Occurrence, and Inventory flows.
- HOST-VERIFIED: the combined authenticated Admin, claim, management, and
  Provider portal browser suite completed with 12 tests passing after a clean
  local database reset.
- HOST-VERIFIED: Provider claims RLS integration, Admin operations RLS
  integration, and private claim-evidence Storage security integration passed.
- REPOSITORY-VERIFIED: no migration or business schema change was required;
  existing database-owned membership and Provider RPC boundaries remain the
  authorization source of truth.

The deterministic PRE_REVIEW_GATE remains the final candidate-bound gate.
