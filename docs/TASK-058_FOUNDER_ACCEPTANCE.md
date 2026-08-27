# TASK-058 Founder Acceptance

Date: 2026-08-27

## Release decision

The Provider Portal is accepted for the authorized TASK-054–058 wave when all
checks below are observed on the candidate-bound local runtime. No new business
functionality is introduced by this release gate.

## Founder checklist

1. A visitor can understand the Provider entry page and choose sign-up or
   sign-in without seeing technical identifiers.
2. An anonymous visit to the Provider workspace reaches the safe Provider
   sign-in destination and does not expose private data.
3. A signed-in Provider sees the correct workspace context and can distinguish
   Profile, Locations, Courses, Sessions, Schedule, and Capacity.
4. Each Provider module has its own stable route, heading, selected navigation
   state, and recoverable loading/empty/error behavior.
5. Switching between manageable Providers never changes the selected Provider
   through a client-supplied identity or leaks another Provider’s data.
6. Profile editing rejects malformed structured input with a clear message and
   preserves the rest of the workspace.
7. Location, course, session, schedule, and capacity workflows retain their
   existing validation, timezone/DST, concurrency, and authorization behavior.
8. Provider claim, private evidence, Needs Information, supplemental evidence,
   resubmission, approval, and manageable-Provider states remain reachable.
9. Public Provider pages remain separate from private management pages and do
   not reveal private claim or evidence information.
10. The mobile shell presents a usable menu/drawer, localized labels, clear
    selected states, and no clipped or inaccessible primary controls.
11. English and Simplified Chinese Provider entry/navigation labels are
    understandable and route changes preserve the selected language.
12. Account profile and account security remain reachable from Provider
    management without losing context or opening an unsafe redirect.
13. Runtime identity, logs, and rendered UI expose no passwords, tokens,
    private keys, cookie values, or raw Auth errors.
14. Repository quality gates, relevant authenticated journeys, visual evidence,
    and the Founder checklist are all recorded before release approval.

## Evidence

### Runtime

- Candidate: `4ba340b7da802f7e40c5947b6f26f8bda5f58fbd` (`task-057-complete`)
- Runtime endpoint: `http://127.0.0.1:3100/api/runtime-identity`
- Observed response: service `elumi360`, environment `local`, request port
  `3100`, configured port `3100`, runtime ID `null`.
- Runtime is the repository-owned local E2E server on port 3100; no hosted or
  production mutation was used.

### Repository and journey gates

- `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm test`, and
  `npm run build` passed; the unit suite passed 65 files and 250 tests.
- `npm run test:e2e:auth -- e2e-auth/provider-management.spec.ts` passed 5/5.
- The authenticated mobile Chinese journey verified the malformed-profile
  error, localized drawer, six independent module links, route headings, and
  account/security navigation.
- Browser inspection verified the localized Provider entry page, anonymous
  safe redirect, and mobile drawer state.

### Visual artifacts

- [Provider entry — desktop/localized](../TASK-058-provider-entry-zh.png)
- [Provider entry — mobile/localized](../TASK-058-provider-entry-mobile-zh.png)

### Scope and known limitations

The full Claim/evidence lifecycle depends on the existing authenticated fixture
and storage-backed suites; TASK-058 adds no claim schema or storage behavior.
No unresolved business rule was discovered. TASK-059 and later domains are
outside this authorization and must not be started.
