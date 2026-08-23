# TASK-034 Validation Evidence

## Scope

Inventory and capacity foundation only. This task does not implement registration, booking, payments, attendance, trials, family workflows, or TASK-035 functionality.

## Acceptance-criteria evidence

- **AC1 — REPOSITORY-VERIFIED:** `supabase/migrations/20260912000000_task034_inventory.sql` creates one inventory row per occurrence with a foreign key, uniqueness, non-negative checks, and a database check that held, reserved, and confirmed counts do not exceed capacity. Provider and admin access is derived through the occurrence/session/program/provider relationship.
- **AC2 — REPOSITORY-VERIFIED:** `provider_update_inventory` locks the row with `FOR UPDATE`, validates the expected timestamp, and applies bounded updates transactionally. `scripts/test-inventory-rls.mjs` exercises concurrent updates and requires exactly one success and one `40001` conflict.
- **AC3 — REPOSITORY-VERIFIED:** `public_list_occurrence_inventory` returns availability only from persisted inventory and derives `remaining_capacity` from persisted counts. No public projection is emitted for an occurrence without an inventory row.
- **AC4 — REPOSITORY-VERIFIED:** RLS, least-privilege grants, server-side verified claims, invalid/unauthorized/conflict paths, and success/invalid/failed/rejected audit paths are covered by the migration, server module, unit parser tests, and the inventory RLS regression script.
- **AC5 — REPOSITORY-VERIFIED:** Provider and public surfaces present capacity/remaining availability and explicitly state that the feature does not provide booking or registration. No booking mutation or registration implication was added.
- **AC6 — REPOSITORY-VERIFIED:** Provider, admin, and public surfaces include English/Chinese labels, semantic regions, alert/status feedback, and responsive grid classes. `e2e-auth/provider-portal.spec.ts` covers the authenticated provider workflow through inventory creation.

## Repository validation

- **REPOSITORY-VERIFIED:** `npm run db:reset`
- **REPOSITORY-VERIFIED:** `npm run db:types`
- **REPOSITORY-VERIFIED:** `npm run db:lint`
- **REPOSITORY-VERIFIED:** `npm run test:inventory:rls`
- **REPOSITORY-VERIFIED:** `npm run typecheck`
- **REPOSITORY-VERIFIED:** `npm run lint`
- **REPOSITORY-VERIFIED:** `npm run format:check`
- **REPOSITORY-VERIFIED:** `npm test`
- **HOST-VERIFIED:** `npm run test:e2e:auth -- --grep "bounded Session" --workers=1`
- **UNVERIFIED:** Mobile browser execution was not available in this worker invocation; responsive source inspection is repository-verified.

## Business-rule note

`TODO-BUSINESS-RULE`: inventory is currently one-to-one with an occurrence and uses held/reserved/confirmed counters as bounded persisted projections. Registration and booking semantics belong to a later owning task.
