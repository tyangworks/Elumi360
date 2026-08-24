# TASK-040 Validation

## Acceptance-criteria sweep

- Provider entry: anonymous visitors are redirected through the existing
  sign-in flow; authenticated users without memberships retain the existing
  create/claim entry; authorized members land on a Provider dashboard.
- Provider shell: desktop sidebar and mobile drawer expose Overview, Profile,
  Locations, Programs, Sessions, Schedule & occurrences, Capacity & inventory,
  Account, and View Public Page without Admin or consumer Marketplace links.
- Provider context: dashboard counts and management navigation are resolved
  from the server-side manageable Provider list; a query-selected Provider is
  accepted only when it is in that authorized list.
- Scope: no platform role, service-role client, business schema, CRM
  analytics, or TASK-045+ functionality was added.

## Validation evidence

- REPOSITORY-VERIFIED: strict typecheck, full unit suite (61 files / 231
  tests), formatting, lint, and production build after the shell
  implementation.
- HOST-VERIFIED: authenticated Provider management browser coverage for
  anonymous routing, create/claim entry, member dashboard, direct profile
  navigation, public preview, mobile drawer, Chinese UI, and Admin leakage
  boundary; the focused authenticated suite passed 5 tests and the existing
  provider/location/program/session browser suite passed 4 tests. The public
  browser suite passed all 17 tests.
- UNVERIFIED: none; the deterministic PRE_REVIEW_GATE passed for the current
  candidate.

## Failure-first notes

- Anonymous `/provider` routing uses the existing sanitized sign-in return
  path.
- A non-member Provider identifier continues through the existing server-side
  `provider_get_manageable` authorization boundary and does not expose a
  management shell.
- Invalid Provider profile input remains covered by the existing authenticated
  management regression.

## Deterministic gate

`PRE_REVIEW_GATE_PASSED: TASK-040`
