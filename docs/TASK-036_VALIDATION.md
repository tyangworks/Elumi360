# TASK-036 Validation Evidence

## Scope

This candidate replaces the Admin presentation with a dedicated operator
shell. It adds no schema, generated database type, business table, field,
enum, trigger, function, or business-view contract. TASK-037 remains
unstarted.

## Acceptance-criteria evidence

- **AC1 — REPOSITORY-VERIFIED:** Admin pages use a persistent desktop sidebar
  grouped as Overview, Marketplace, Data, and Operations. The old horizontal
  Admin strip is no longer the primary navigation.
- **AC2 — HOST-VERIFIED:** The focused authenticated Admin journey reaches the
  Provider, Claims/Operations, Import/Export, Taxonomy, Governance/Operations,
  and Audit destinations and verifies the active sidebar state. Claims and
  Operations use distinct hash targets on the shared operations surface, so
  exactly one destination is current at a time.
- **AC3 — REPOSITORY-VERIFIED:** `/admin` presents an operator attention view
  using existing claims, import, taxonomy, and audit destinations without
  inventing counts or analytics data.
- **AC4 — HOST-VERIFIED:** The focused authenticated Admin journey switches to
  Chinese, changes to a 390px viewport, opens the Admin drawer, follows the
  Audit link, and confirms the drawer closes after navigation.
- **AC5 — HOST-VERIFIED:** Credential-free protected-route and focused Admin
  journeys preserve the existing server-derived authorization boundary.
- **AC6 — REPOSITORY-VERIFIED:** Admin header branding, View Site, Account,
  locale control, active states, semantic landmarks, keyboard links, and
  localized English/French/Chinese labels are implemented.

## Validation commands

- **REPOSITORY-VERIFIED:** `npm run format:check`
- **REPOSITORY-VERIFIED:** `npm run lint`
- **REPOSITORY-VERIFIED:** `npm run typecheck`
- **REPOSITORY-VERIFIED:** `npm test` — 60 test files, 219 tests passed.
- **REPOSITORY-VERIFIED:** `npm run build`
- **HOST-VERIFIED:** `npm run db:reset` — local database only, used to restore
  deterministic seeded fixtures after prior local E2E mutations.
- **HOST-VERIFIED:** `npm run db:lint`
- **HOST-VERIFIED:** `npm run db:types`, with no generated-type diff.
- **HOST-VERIFIED:** `npm run test:e2e` — 17 public/credential-free journeys
  passed.
- **HOST-VERIFIED:** `npx playwright test --config=playwright.auth.config.ts
e2e-auth/admin-console.spec.ts` — 2 focused Admin lifecycle, navigation,
  locale, drawer, import/export, audit, and unauthorized-access journeys
  passed.
- **UNVERIFIED:** Independent visual review and real-device assistive
  technology testing remain Reviewer scope.

## Candidate boundaries

- No Supabase migration or generated database type was added or changed for
  TASK-036.
- No authorization model, provider schema, import contract, taxonomy business
  model, analytics domain, or future-route placeholder was introduced.
