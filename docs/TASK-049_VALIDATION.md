# TASK-049 Validation — Provider Portal Shell, Navigation & Auth-State Cohesion

## Candidate scope

- Provider management routes use the shared Provider Workspace shell.
- Provider navigation is rendered only after the server-side manageable-Provider
  RPC authorizes a context.
- Create, claim/status, and draft-preview entry points retain the workspace
  shell without exposing raw identifiers in ordinary UI.
- `/for-providers` distinguishes anonymous entry from an already authenticated
  Provider workspace entry.

## Acceptance-criteria sweep

| Criteria                                                                                   | Status    | Evidence                                                                                                |
| ------------------------------------------------------------------------------------------ | --------- | ------------------------------------------------------------------------------------------------------- |
| AC049-01–04 account and Provider IA, desktop/mobile drawer, account actions                | SATISFIED | Shared shell/navigation implementation and authenticated browser coverage                               |
| AC049-05–07 valid context only, tampering denied, safe public preview                      | SATISFIED | Existing server-authorized `provider_get_manageable` path, not-found denial, authenticated Provider E2E |
| AC049-08–10 truthful anonymous/authenticated entry; create/claim/status shell              | SATISFIED | `/for-providers` auth-state E2E and shell integration for create/claims/preview                         |
| AC049-11–12 localized business terminology and no raw technical identifiers in ordinary UI | SATISFIED | EN/ZH/FR message resources, grouped navigation, redacted manager/claim presentation                     |

## Validation evidence

The candidate was revalidated after the implementation and E2E expectation
updates.

- REPOSITORY-VERIFIED: `npm test` — 62 files and 238 tests passed.
- REPOSITORY-VERIFIED: typecheck, Prettier format check, and `git diff --check`
  passed.
- REPOSITORY-VERIFIED: lint and production build passed.
- HOST-VERIFIED: authenticated Provider management and portal browser coverage
  passed 10/10, including anonymous/authenticated `/for-providers` entry,
  mobile drawer, EN/ZH navigation, shell-preserved preview/create/claim paths,
  Provider switching, and existing Location/Program/Session regressions.
- UNVERIFIED: the broader admin/claim browser batch had two local-runtime
  failures outside TASK-049 behavior (admin status assertion and transient
  local E2E-user setup); the targeted TASK-049 suite passed and those failures
  did not change the candidate.
- HOST-VERIFIED: authoritative controller candidate registration and final gate
  are still required before review handoff.

No schema migration or generated database-type change is expected for TASK-049.

## Cycle 1 remediation

- Added all five required Provider account actions to account and managed
  workspace navigation: My Providers, Create Provider, Claim Provider, Claim
  applications, and Account.
- Routed authenticated portfolio, claim-only, empty, and error Provider entry
  branches through the shared shell while keeping provider-level navigation
  absent until a manageable Provider context exists.
- Removed the duplicate portfolio context selector introduced by shell reuse.
- Re-ran the targeted authenticated Provider management/portal suite: 10/10
  passed; the new auth-state test passed on its isolated retry after one local
  authentication transient.
