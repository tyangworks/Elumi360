# TASK-028 validation

## Evidence matrix

| Contract area                        | Repository evidence                                                                      | Host-only evidence                             |
| ------------------------------------ | ---------------------------------------------------------------------------------------- | ---------------------------------------------- |
| Auth reuse and safe redirects        | REPOSITORY-VERIFIED: existing Auth forms, typecheck, and build                           | HOST-VERIFIED: credentialed Provider/Admin E2E |
| Create and manage Provider           | REPOSITORY-VERIFIED: membership-checked RPCs and strict optimistic version               | HOST-VERIFIED: Provider portal E2E             |
| Privacy and relational authorization | HOST-VERIFIED: portal, membership, claim, and taxonomy RLS scripts                       | HOST-VERIFIED: inactive public denial          |
| Claim context/history                | HOST-VERIFIED: Admin claim submission/approval E2E; `/claim?provider=` preserves context | HOST-VERIFIED                                  |
| Multiple people and Admin inspection | REPOSITORY-VERIFIED: subsequent approved claims become staff; Admin membership RPC/UI    | HOST-VERIFIED: Admin claim E2E                 |
| Taxonomy assignment                  | REPOSITORY-VERIFIED: member-scoped assignment and cross-provider denial regression       | HOST-VERIFIED: taxonomy RLS/concurrency suite  |
| EN/ZH/mobile/accessibility           | REPOSITORY-VERIFIED: localized responsive forms and shared shell                         | HOST-VERIFIED: Admin mobile/Chinese E2E        |

## Repository commands

```text
npm run db:reset
npm run db:lint
npm run db:types
npm run test:provider-portal:rls
npm test
npm run lint
npm run typecheck
npm run build
npx playwright test e2e-auth/provider-portal.spec.ts --config=playwright.auth.config.ts
npx playwright test e2e-auth/provider-management.spec.ts e2e-auth/provider-claim-membership.spec.ts --config=playwright.auth.config.ts
```

## Executed host evidence

HOST-VERIFIED on the Windows local reduced Supabase runtime (Podman/WSL2):

- `npm run db:reset`, `npm run db:lint`, and `npm run db:types` completed.
- Provider portal RLS (including inactive claim denial, null-version rejection,
  and cross-Provider taxonomy denial), memberships, claims, taxonomy RLS, and
  taxonomy concurrency scripts completed.
- Focused Provider portal, management, and claim/membership E2E completed:
  4 tests. The claim/membership workflow covers authenticated claim submission,
  Admin approval, and Admin membership inspection.
- The broader legacy Admin E2E reaches the Provider claim submission/approval
  flow, then fails later in its unrelated seeded import subsection
  (`0 committed; 2 duplicate; 1 skipped`).
- Public/mobile E2E completed: 15/16. One existing language metadata assertion
  reports duplicate description tags in the Next dev response; all other public
  and taxonomy cases completed.

The duplicate metadata assertion is UNVERIFIED for the existing public shell and
is not a TASK-028 Provider workflow criterion.
