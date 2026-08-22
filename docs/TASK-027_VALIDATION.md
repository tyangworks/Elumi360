# TASK-027 Stabilization Validation

This document records the human-authorized TASK-027 stabilization sweep. The
normal review cycles 1–3 and final remediation review 1/1 remain preserved in
C:\Elumi360-Automation.

| Acceptance area                     | Implementation / invariant / failure behavior                                                                                                                                                                                                                | UX, locale, and evidence                                                                                                                  |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Concepts and scope                  | Provider Types and Activity Categories remain separate tables and joins; Activity Categories are reusable by future Programs; no Program or later-domain schema was added.                                                                                   | REPOSITORY-VERIFIED: migrations, generated types, and route/build inspection.                                                             |
| Canonical identity and hierarchy    | Bounded immutable code/slug, EN/ZH labels, deterministic sort, parent cycle guard, active/deprecated lifecycle, hard-delete guard, active-successor checks, and truthful invalid/conflict errors.                                                            | REPOSITORY-VERIFIED: Vitest, lint, typecheck, build. HOST-VERIFIED: reset/lint/types and authenticated Admin browser workflow.            |
| Provider relationships and matching | Provider Type and Activity Category assignments are distinct, exact legacy matching remains reviewable, active-only new assignment is enforced, and merges move/deduplicate relationships atomically.                                                        | HOST-VERIFIED: taxonomy RLS script and competing real-client merge regression.                                                            |
| Merge concurrency and recovery      | Database-owned merge locks source/target rows in deterministic order, validates the expected timestamp while locked, moves assignments and aliases, and deprecates the source in one transaction. A losing concurrent request returns a conflict.            | HOST-VERIFIED: npm run test:taxonomy:concurrency; Admin confirmation/feedback E2E.                                                        |
| Public discovery and privacy        | Active canonical taxonomy and public assignments support category browse and alias-aware search through a narrowly scoped matcher; aliases have no anonymous SELECT grant/policy and are absent from public projections/pages.                               | HOST-VERIFIED: taxonomy RLS, public mobile/bilingual category E2E, and Admin alias/public non-leak E2E.                                   |
| Admin operations                    | Admin list/create/alias/assignment/merge workflows use canonical selectors with labels and context; no required workflow asks for a pasted UUID. Server actions preserve verified Admin authorization and localized pending/success/error/conflict feedback. | HOST-VERIFIED: authenticated Admin taxonomy E2E on the local Windows host; EN/ZH strings are repository-verified.                         |
| Failure and security paths          | Invalid identifiers, duplicate identities, hierarchy cycles, self/inactive merges, stale/concurrent merges, unauthorized writes, deprecated assignments, and database failures return denial/error rather than false success.                                | REPOSITORY-VERIFIED: strict type/lint/unit/build gates. HOST-VERIFIED: RLS, concurrency, and authenticated/anonymous browser regressions. |
| Operational gates                   | New schema behavior is migration-only; generated types were regenerated; no service-role client, secret, later-domain schema, or production mutation was introduced.                                                                                         | HOST-VERIFIED: local reduced Supabase reset, lint, generated types, RLS, concurrency, and E2E.                                            |

## Authoritative local host commands

    npm run supabase:start
    npm run db:reset
    npm run db:lint
    npm run db:types
    npm run test:taxonomy:rls
    npm run test:taxonomy:concurrency
    npm run start:e2e
    npx playwright test e2e-auth/taxonomy.spec.ts --config=playwright.auth.config.ts
    npx playwright test tests/e2e/taxonomy.spec.ts --config=playwright.config.ts

All commands above were executed against the local Windows reduced Supabase
runtime during this stabilization. No hosted or production Supabase mutation
was performed.
