# TASK-020 — Public Alpha Release Candidate

Status: PLAN
Range: Public Alpha hard stop; TASK-021 must remain NOT STARTED / BLOCKED.

## Objective

Produce a coherent, deterministic, demo-ready Public Alpha release candidate
for the existing Provider directory, search, detail, authentication, claim,
and authorized-admin review funnel. A reviewer must be able to reset local
data, browse meaningful Providers, search with understandable relevance, move
through English and Simplified Chinese public and authenticated journeys on
desktop and mobile, and verify that private/import/admin boundaries remain
safe. The release candidate must be deployable as the existing Next.js
modular monolith without introducing later product domains.

## Dependencies and repository truth

- TASK-016 through TASK-019 are complete and are the only active product
  foundations for this task.
- Existing App Router, typed Supabase SSR clients, Provider import/search,
  Auth/Profile, claim, admin-operation, i18n, UI, and Playwright boundaries are
  authoritative.
- Existing local `supabase/seed.sql` already provides one deterministic active
  Provider. Task work must improve demo coverage without changing production or
  hosted Supabase state.
- `PROJECT_STATE.md` and this contract are documentation/planning truth; the
  controller remains the only automation-state writer.

## Architectural baseline

- Keep the modular monolith: routes in `src/app`, domain behavior in
  `src/modules`, shared UI in `src/components`, technical boundaries in
  `src/lib`.
- Server Components remain the default. Client components are limited to
  interaction and form state.
- Public reads use canonical active Provider data and existing relevance
  search. Admin/import/claim data remains server-authorized and private.
- Local demo fixtures belong in seed/fixture tooling, not in application
  hard-coded production reads or browser code.
- Deployment configuration must use existing typed environment boundaries and
  platform secrets; no new provider, paid service, or credential is invented.

## Binding decisions

- TASK-020 is release-candidate hard stop. Do not start TASK-021.
- Demo data is deterministic, fictional, clearly labeled as fixture data where
  needed, idempotent on local reset, and representative across categories and
  localities. No real personal information or credentials.
- Search quality is judged by the existing explainable ranking and stable
  tie-breakers; no ratings, popularity, click-through, advertising, AI/vector
  search, or fabricated review signals.
- English and Simplified Chinese are required for owned public/auth/claim/admin
  UI. French remains supported where existing resources require it but is not
  the acceptance focus.
- No hosted Supabase mutation, deployment, commit, tag, or closure is part of
  Developer work.

## Scope

In scope:

- Deterministic local/demo Provider fixtures and safe import-demo fixtures
  using existing schemas and ingestion contracts.
- Public directory/detail/search/relevance regression with realistic fixture
  coverage and stable sort/pagination.
- Full English/Chinese browse → detail → sign-in → claim → claim status and
  authorized admin review demo path where local credentials are available.
- Desktop/mobile Playwright coverage, accessibility/visual consistency, error,
  empty, loading, and unavailable-data states.
- Security regression for public/private import, claim, membership, and admin
  boundaries; deployment/environment/configuration audit; release readiness
  documentation/checklist.

Out of scope:

- Programs, Sessions, Occurrences, Inventory, Registrations, Payments, CRM,
  Billing, Reviews, Messaging, or any later marketplace domain.
- Generic RBAC, role-management UI, provider ownership as a platform role,
  service-role application clients, new OAuth providers, MFA, or new paid
  integrations.
- Hosted deployment, hosted data mutation, production credential creation,
  real customer/provider data, crawler operations, analytics, or billing.

## Schema, migrations, constraints, functions, triggers

- Prefer no schema change. Existing Provider/import/claim/admin schemas and
  database functions are authoritative.
- If a schema change is genuinely required for deterministic fixtures or a
  release blocker, add a new descriptive migration first; never edit an
  executed migration or generated types manually.
- No new trigger or function is allowed merely to support demo presentation.
- If schema work occurs, required order is migration → local `db:reset` →
  `db:lint` → `db:types` → affected/RLS tests. Never mutate linked/hosted DB.

## Grants, RLS, and authorization

- Preserve least-privilege grants and existing RLS for active public Providers,
  private import records, claimant-owned claims, memberships, profiles, and
  database-owned platform admin roles.
- Public pages must not expose raw import payload/provenance, pending imports,
  private claims, memberships, profiles, or role assignments.
- Admin review remains protected by verified `auth.getClaims()` and the existing
  `has_platform_role`/operation boundaries. Client identity and client-supplied
  admin/provider ownership are never trusted.
- Run applicable local RLS scripts; distinguish unavailable host-only results
  from repository-verified results.

## Modules, routes, and APIs

Review and extend only existing modules/routes as needed:

- `src/modules/providers`, `src/modules/providers/import`, and claim modules.
- `src/modules/auth`, `src/modules/profiles`, `src/modules/authorization`.
- `src/modules/admin/operations`.
- Public `/`, `/providers`, `/providers/[slug]`; Auth `/sign-in`, `/sign-up`,
  `/auth/recovery`, `/auth/recovery/update`; account `/account`,
  `/account/profile`, `/account/provider-claims`; protected
  `/admin/operations`.
- Existing Server Actions/RPC calls remain the API boundary. Do not create a
  public API for fixture/demo convenience.

## Validation and error handling

- Validate and bound all fixture/import/search inputs at server boundaries.
- Preserve deterministic normalization, deduplication, ranking, pagination,
  and safe internal redirects.
- Error states must be safe, localized, actionable, and must not reveal raw
  provider/Auth/database errors, tokens, secrets, or private records.
- Demo data failures must fail loudly in local fixture/test setup rather than
  silently producing an empty or misleading release candidate.
- Unavailable OAuth/local Supabase credentials must produce a documented,
  credential-free-safe path; do not weaken auth checks to make demos pass.

## Tests and validation gates

Required repository gates:

- `npm run format` and `npm run format:check`
- `npm run lint`
- `npm run typecheck`
- `npm test -- --run`
- `npm run build`
- `npm run test:e2e:ci`
- `git diff --check`

Required owned regressions:

- realistic fixture/data-quality and deterministic import/idempotency tests;
- search relevance, stable sorting, pagination, empty/error-state tests;
- English/Simplified Chinese and mobile semantic/accessibility tests;
- auth, claim Pending/Approved/Rejected, admin authorization/privacy tests;
- deployment/environment configuration audit tests where applicable.

If schema/RLS is touched, also run `supabase:start`, `supabase:status`,
`db:reset`, `db:lint`, `db:types`, and every affected RLS script. Do not
fabricate host-only PASS when the local runtime is unavailable.

## Host validation and E2E

- Default CI E2E remains credential-free and uses the production build.
- Local Windows Auth/Profile/admin E2E uses the documented manually running
  host and local Supabase workflow; it must never require hosted credentials.
- Validate at desktop and mobile viewport sizes, including keyboard navigation,
  language switching, deep links, safe redirects, refreshes, and error states.
- Host validation results must identify the command, environment, and whether
  the result is host-verified or repository-verified.

## Documentation and security checklist

- Update only relevant authentication, testing, alpha-readiness, environment,
  or demo-fixture documentation; state setup, reset, credentials, and known
  limitations clearly.
- No real `.env` files, secrets, service-role keys, tokens, passwords, or
  personal information are committed or logged.
- Verify no client-trusted identity, open redirect, public private-data leak,
  insecure admin bypass, or unsafe hosted mutation was introduced.
- Verify deployment config has no hard-coded host/secret and uses the existing
  typed environment boundary.

## Product acceptance criteria

- Data quality: local reset produces a useful, coherent, deterministic catalog
  with valid names, slugs, categories/localities, descriptions, and websites;
  no duplicate fixture identity or accidental private data.
- Import correctness: demo ingestion is replay-safe and visibly distinguishes
  imported/pending/published behavior without publishing unreviewed records.
- Search relevance: exact/strong name matches outrank category/locality and
  description matches; result order and page boundaries remain stable across
  repeated requests.
- User journey: a first-time visitor can browse, search, open a Provider,
  understand the Claim CTA, authenticate, submit a claim, see claim status, and
  an authorized admin can find and complete the existing review workflow.
- Visual quality: public, auth, claim, and admin screens have consistent
  hierarchy, readable states, no overflow, usable focus targets, and coherent
  loading/empty/error behavior.
- Bilingual: the owned public and full-funnel UI is natural and complete in
  English and Simplified Chinese, with no accidental raw message keys.
- Mobile: the primary journey is usable at the owned mobile viewport without
  clipped navigation, inaccessible controls, or horizontal scrolling.
- Demo usability: documented local setup/reset is repeatable by a reviewer;
  the demo never depends on hidden production data or external credentials.

## Definition of Done

- Complete implementation and TASK-020 contract remain within scope.
- All applicable acceptance criteria and validation gates pass with evidence.
- No unowned domain, schema, secret, hosted mutation, commit, tag, or closure.
- Documentation and release-readiness checklist reflect actual repository
  behavior and any verified host limitation.
- Implementation is left uncommitted and controller is moved only through
  `pilot.ps1 ready-for-review` after validation.

## Reviewer focus

Review deterministic fixture/data quality, import replay safety, search
relevance and stable pagination, full English/Chinese user journey, mobile and
visual quality, auth/claim/admin privacy, deployment readiness, secret/config
hygiene, reproducibility, and proof that TASK-021 and all excluded domains
remain untouched.
