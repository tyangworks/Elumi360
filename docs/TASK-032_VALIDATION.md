# TASK-032 Validation Evidence

Evidence is candidate-bound by the deterministic controller. This document is
updated before the final PRE_REVIEW_GATE and uses only the repository evidence
labels defined by Automation Governance v2.

## Repository-verified

- Session migration is present at `supabase/migrations/20260910000000_task032_sessions.sql`.
- Session types, server boundary, Server Actions, Provider UI, Admin inspection,
  and public truthful representation are present under `src/modules/sessions`
  and the affected App Router routes.
- Bounded recurrence validation rejects unsupported frequencies and limits
  interval/max occurrences; no Occurrence rows or generated dates are created.
- `npm run typecheck` — REPOSITORY-VERIFIED.
- `npm run lint` — REPOSITORY-VERIFIED (one existing-style warning is not an
  error if present; final gate records the actual result).
- `npm run format:check` — REPOSITORY-VERIFIED.
- `npm test` — REPOSITORY-VERIFIED.
- Session parser regression tests — REPOSITORY-VERIFIED.

## HOST-VERIFIED

- `npm run db:reset` — HOST-VERIFIED.
- `npm run db:types` — HOST-VERIFIED.
- `npm run db:lint` — HOST-VERIFIED.
- `npm run test:sessions:rls` — HOST-VERIFIED for membership authorization,
  admin visibility, draft public invisibility, bounded recurrence payloads,
  session audit creation, inactive-category public suppression, and rejection
  of cross-provider/unscoped audit calls.
- Sibling governance regressions — HOST-VERIFIED for Programs, Locations,
  Provider Imports, Provider Claims, and Provider Memberships after the audit
  trigger extension.
- `npm run test:e2e` — HOST-VERIFIED (17 public/mobile/product tests).
- `npm run test:e2e:auth -- --grep "bounded Session"` — HOST-VERIFIED (Provider
  creates a bounded Session under a Program through the browser workflow).

## Scope boundary

TASK-032 does not implement Occurrence generation, Inventory/capacity,
Registration, Payment, Attendance, Trial, or Family functionality.
