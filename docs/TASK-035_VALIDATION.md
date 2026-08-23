# TASK-035 Validation Evidence

## Scope

This candidate consolidates the existing public Marketplace and Admin
experience. It adds no schema, generated database type, business table, field,
enum, trigger, function, or business-view contract. TASK-036 remains
unauthorized and unstarted.

## Acceptance-criteria evidence

- **AC1 — REPOSITORY-VERIFIED:** `/` is discovery-first, submits to canonical
  `/discover`, renders supported taxonomy entry, and uses existing typed
  discovery results/programs with truthful empty and error states.
- **AC2 — HOST-VERIFIED:** The credential-free public E2E suite covers
  `/discover` search/filter URL state, real result cards, empty/unavailable
  paths, locale switching, responsive widths, and public navigation.
- **AC3 — HOST-VERIFIED:** Public E2E covers Provider directory → Provider
  detail → existing Claim context, plus public locations, programs, sessions,
  occurrences, and persisted availability presentation where fixtures expose
  those facts. The current Provider member context suppresses the Claim CTA.
- **AC4 — HOST-VERIFIED:** Public E2E covers the responsive mobile menu,
  keyboard-visible semantic navigation, English/Chinese/French locale shell
  behavior, and route-preserving locale changes.
- **AC5 — HOST-VERIFIED:** Focused authenticated Admin E2E reaches Providers,
  Claims, Taxonomy, Import/Export, Data Quality, Governance/Operations, and
  Audit through the Admin workflow and exercises Chinese and mobile states.
- **AC6 — REPOSITORY-VERIFIED:** Shared Admin navigation, responsive public
  navigation, route loading state, Admin error/retry state, semantic
  landmarks, labels, focus styles, and action placement are implemented in
  the existing UI shell and primitives.
- **AC7 — HOST-VERIFIED:** Credential-free E2E verifies anonymous protected
  route redirects; authenticated Admin E2E verifies Admin reachability and the
  existing server-derived authorization boundary.
- **AC8 — REPOSITORY-VERIFIED:** `docs/ADMIN_IA.md` records the implemented
  operator-first grouping and future-capability classification rule.

## Validation commands

- **REPOSITORY-VERIFIED:** `npm run format:check`
- **REPOSITORY-VERIFIED:** `npm run lint`
- **REPOSITORY-VERIFIED:** `npm run typecheck`
- **REPOSITORY-VERIFIED:** `npm test` — 59 test files, 215 tests passed,
  including homepage discovery/category failure-state regression coverage.
- **REPOSITORY-VERIFIED:** `npm run build`
- **HOST-VERIFIED:** `npm run db:reset`
- **HOST-VERIFIED:** `npm run db:lint`
- **HOST-VERIFIED:** `npm run db:types`, with no generated-type diff.
- **HOST-VERIFIED:** `npm run test:e2e` — 17 public/credential-free journeys
  passed.
- **HOST-VERIFIED:** `npm run test:e2e:auth -- --grep "local admin can browse"`
  — focused Admin workflow passed.
- **UNVERIFIED:** Independent visual review and real-device assistive
  technology testing were not available in this Worker invocation.

## Review-cycle remediation

- Homepage discovery and taxonomy failures now remain distinct from genuine
  empty states and render localized error copy.
- Admin loading and error boundaries now use the request/document locale for
  supported English, French, and Chinese experiences.

## Candidate boundaries

- No Supabase migration or generated database type was added or changed for
  TASK-035.
- No new authorization model, claim semantics, availability semantics,
  booking, enrollment, payment, attendance, CRM, family, notification, or
  future-route placeholder was introduced.
