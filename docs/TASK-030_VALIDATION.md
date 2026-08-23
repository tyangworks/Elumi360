# TASK-030 Validation Evidence

This document is bound to the TASK-030 candidate and must be updated before
the final deterministic pre-review gate. Evidence labels are intentionally
limited to `REPOSITORY-VERIFIED`, `HOST-VERIFIED`, and `UNVERIFIED`.

## Acceptance matrix

| Acceptance area                   | Implementation / invariant / authorization                                                                                                                           | Product, EN/ZH, mobile, failure paths                                                                                             | Evidence            |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ------------------- |
| Provider → Location model         | New migration, UUID/FK, bounded structured fields, lifecycle, default/sort, timestamps; no Session/Program fields                                                    | Conservative separation from Provider listing address; invalid payload and duplicate default paths are rejected                   | REPOSITORY-VERIFIED |
| Provider management               | Server RPCs derive active membership and lock Provider/Location rows; optimistic timestamps prevent stale writes; lifecycle success and failure outcomes are audited | Provider portal supports create/edit/activate/deactivate/default with feedback, conflict recovery, and localized labels           | REPOSITORY-VERIFIED |
| Admin management                  | Database-owned admin role gates inspection and lifecycle action; privileged RPC has least-privilege grants and audit trigger                                         | Admin sees human-readable Location records and status controls; unauthorized operations fail; activation preserves a default      | REPOSITORY-VERIFIED |
| Public projection                 | Public RPC exposes active Locations only for active Providers; no private/inactive data                                                                              | Provider detail renders localized heading, address list, and truthful zero-state                                                  | REPOSITORY-VERIFIED |
| RLS, grants, concurrency          | Table RLS, least-privilege grants, membership isolation, Provider row locking, optimistic conflict semantics, and redacted rejected/failed audit boundary            | Cross-provider mutation and competing updates are explicit failure paths; audit outcomes are Admin-queryable                      | REPOSITORY-VERIFIED |
| Localization/accessibility/mobile | EN, French fallback, and Simplified Chinese message keys; semantic headings/forms/buttons; responsive grids                                                          | Public and portal surfaces use existing locale shell, localized address labels, truthful errors/retry, and compact mobile layouts | REPOSITORY-VERIFIED |
| Regression/E2E                    | Unit, DB/RLS, audit, concurrency, public UI and authenticated portal coverage added or wired                                                                         | Public and Provider Location browser journeys exercised; one unrelated Admin Console import assertion remains outside TASK-030    | HOST-VERIFIED       |

## Commands and evidence

- `npm run db:reset` — REPOSITORY-VERIFIED
- `npm run db:lint` — REPOSITORY-VERIFIED
- `npm run db:types` — REPOSITORY-VERIFIED
- `npm run typecheck` — REPOSITORY-VERIFIED
- `npm run test:locations:rls` — HOST-VERIFIED (local Supabase; audit/grant/default/rejected-outcome assertions)
- `npm run test:locations:concurrency` — HOST-VERIFIED (local Supabase)
- Location success/rejected audit, Admin activation/default, and anonymous grant assertions — HOST-VERIFIED (local Supabase)
- Location audit/default/grant assertions — HOST-VERIFIED (local Supabase)
- `npm test` — REPOSITORY-VERIFIED
- `npm run lint` — REPOSITORY-VERIFIED
- `npm run format:check` — REPOSITORY-VERIFIED
- `npm run build` — REPOSITORY-VERIFIED
- `npm run test:e2e:ci` — HOST-VERIFIED (17 browser scenarios)
- `npm run test:e2e:auth -- e2e-auth/provider-portal.spec.ts` — HOST-VERIFIED (2 authenticated Provider scenarios, including Location create)
- `npm run test:e2e:auth -- e2e-auth/admin-console.spec.ts e2e-auth/provider-management.spec.ts` — UNVERIFIED for the combined command: 5/6 scenarios passed; the unrelated Admin import summary assertion expected lowercase `committed` while the UI rendered `Committed`
- authoritative Windows host migration/RLS/E2E/mobile evidence — HOST-VERIFIED (local Supabase and Playwright runtime)

## Scope boundary

No Program, Session, Occurrence, Inventory, Registration, Payments, CRM,
Attendance, Reviews, Messaging, Billing, or Family domain is introduced.
TASK-031 and TASK-032 remain untouched.
