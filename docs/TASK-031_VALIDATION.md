# TASK-031 validation evidence

Evidence is recorded for the final TASK-031 candidate. No Session, Occurrence, Inventory, registration, payment, CRM, attendance, review, messaging, billing, or Family domain is included.

## Acceptance sweep

| Area                                                               | Status              | Evidence                                                                            |
| ------------------------------------------------------------------ | ------------------- | ----------------------------------------------------------------------------------- |
| Program durable identity, Provider ownership, Activity Category FK | REPOSITORY-VERIFIED | `supabase/migrations/20260909000000_task031_programs.sql`; generated database types |
| EN/ZH titles and descriptions, bounded ages, slug validation       | REPOSITORY-VERIFIED | `src/modules/programs/types.ts`; type regression tests                              |
| Draft/active/published lifecycle and optimistic conflict guard     | REPOSITORY-VERIFIED | Provider RPCs in migration; provider actions/UI                                     |
| Optional Location association and zero-location support            | REPOSITORY-VERIFIED | `program_locations`; Provider UI and DB regression                                  |
| Provider authorization and public published-only projection        | HOST-VERIFIED       | `npm run test:programs:rls`; authenticated browser workflow                         |
| Admin inspection                                                   | REPOSITORY-VERIFIED | Admin provider page and Program query                                               |
| Public Provider Program presentation without schedule/seat signals | REPOSITORY-VERIFIED | Public Provider page                                                                |
| Program-backed `/discover` projection with active filtering        | HOST-VERIFIED       | `public_list_discoverable_programs`; discovery page                                 |
| Validated HTTPS media workflow and accessible public rendering     | REPOSITORY-VERIFIED | `program_media_is_valid`; Provider form; public Provider page                       |
| Program success and rejected/invalid mutation audit boundary       | HOST-VERIFIED       | Program audit trigger/RPC; `npm run test:programs:rls`                              |
| Existing Program–Location associations preserved on edit           | REPOSITORY-VERIFIED | Provider relation projection and checked edit controls                              |
| Admin Program inspection is platform-admin-only                    | HOST-VERIFIED       | `admin_list_programs`; unauthorized-member assertion in `test:programs:rls`         |
| Mobile, loading, empty, error, recovery, EN/ZH surfaces            | HOST-VERIFIED       | Authenticated browser workflow; localized UI branches                               |
| Authoritative host DB reset/lint/types                             | HOST-VERIFIED       | `npm run db:reset`, `npm run db:lint`, `npm run db:types`                           |
| Required independent review                                        | UNVERIFIED          | Worker A does not perform review                                                    |

## Repository validation

- REPOSITORY-VERIFIED: `npm run format:check`
- REPOSITORY-VERIFIED: `npm run lint`
- REPOSITORY-VERIFIED: `npm run typecheck`
- REPOSITORY-VERIFIED: `npm test` (198 tests reported by Vitest)
- REPOSITORY-VERIFIED: `npm run build`
- HOST-VERIFIED: `npm run test:programs:rls`
- HOST-VERIFIED: `npm run test:locations:rls`
- HOST-VERIFIED: `npm run test:e2e:auth -- --grep Program`
- HOST-VERIFIED: `npm run test:e2e:auth -- --grep "Program|Location"`
- HOST-VERIFIED: Program E2E was rerun after Cycle 1 fixes against reset local Supabase/browser host.

No secrets or private authentication values are included in this document.
