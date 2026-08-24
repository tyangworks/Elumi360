# TASK-043 validation evidence

Evidence is candidate-bound and uses only the repository evidence labels
defined by Automation Governance v2.

## Acceptance sweep

| Area                                                                                                                | Status              | Evidence                                                                                                                      |
| ------------------------------------------------------------------------------------------------------------------- | ------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Provider-member Program management remains relational and Provider-scoped                                           | REPOSITORY-VERIFIED | Existing Program server/actions and `provider_*_program` RPCs; `npm run test:programs:rls`                                    |
| Program taxonomy selection uses human-readable labels without requiring a stable code/slug input                    | REPOSITORY-VERIFIED | `src/modules/programs/components/program-manager.tsx`; parser regression coverage; authenticated browser workflow             |
| Program natural age values and bilingual fields remain available and bounded                                        | REPOSITORY-VERIFIED | `src/modules/programs/types.ts`; localized Program form; Program parser tests                                                 |
| Program optimistic conflicts, audit, lifecycle, location association, and public visibility are preserved           | HOST-VERIFIED       | `npm run test:programs:rls`; public Provider projection; authenticated Program browser workflow                               |
| Session form uses date/range, recurrence frequency, weekdays, start/end time, and Location as business inputs       | REPOSITORY-VERIFIED | `src/modules/sessions/components/session-manager.tsx`; `src/modules/sessions/types.ts`; authenticated browser workflow        |
| Stable session identifiers are server-derived and recurrence metadata is not an ordinary user input                 | HOST-VERIFIED       | `supabase/migrations/20260916000000_task043_business_input_projection.sql`; authenticated browser workflow without slug entry |
| Session recurrence semantics, validation, conflicts, audit, Provider isolation, and public projection remain intact | HOST-VERIFIED       | `npm run test:sessions:rls`; authenticated and public Playwright workflows                                                    |
| Location selection and Provider A/B isolation remain enforced                                                       | HOST-VERIFIED       | `npm run test:programs:rls`; `npm run test:sessions:rls`; location associations remain server-validated                       |
| TASK-032/TASK-033 timezone and DST regression family remains green                                                  | HOST-VERIFIED       | `npm run test:occurrences:rls`                                                                                                |
| Mobile, loading/error/recovery, accessibility, and EN/ZH Provider workflow                                          | HOST-VERIFIED       | Authenticated Playwright suite and localized Provider UI branches                                                             |
| Public Program/Session projection remains truthful and free of future booking/payment signals                       | HOST-VERIFIED       | `npm run test:e2e`; public Provider projection; authenticated Session workflow                                                |
| Required independent review                                                                                         | UNVERIFIED          | Worker A does not perform Independent Review                                                                                  |

## Repository validation

- REPOSITORY-VERIFIED: `npm run format:check`
- REPOSITORY-VERIFIED: `npm run lint`
- REPOSITORY-VERIFIED: `npm run typecheck`
- REPOSITORY-VERIFIED: `npm test` (61 files, 236 tests)
- REPOSITORY-VERIFIED: `npm run build`

## Authoritative host validation

- HOST-VERIFIED: `npm run db:reset`
- HOST-VERIFIED: `npm run db:lint`
- HOST-VERIFIED: `npm run db:types`
- HOST-VERIFIED: `npm run test:programs:rls`
- HOST-VERIFIED: `npm run test:sessions:rls`
- HOST-VERIFIED: `npm run test:occurrences:rls`
- HOST-VERIFIED: `npm run test:e2e` (17 public/mobile/product tests)
- HOST-VERIFIED: authenticated Provider Management/Program/Session workflows (9 tests)

No secrets or private authentication values are included in this document.
