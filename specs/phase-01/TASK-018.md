# TASK-018 — Public Experience & Bilingual UX

## Objective

Turn the canonical Provider directory and detail pages into a coherent,
demo-safe public product experience in English and Simplified Chinese, with
responsive navigation, useful search/filter controls, clear Provider cards and
details, prominent claim entry points, and accessible loading, empty, and
error states.

## Dependencies and architectural baseline

- TASK-007 UI system, TASK-008 i18n, TASK-009 Provider foundation, TASK-011
  import foundation, TASK-012 directory, TASK-013 claims, TASK-014 admin, and
  TASK-017 search are complete.
- Preserve the modular monolith: routes in `src/app`, Provider behavior in
  `src/modules/providers`, shared UI in `src/components`, i18n in
  `src/lib/i18n`.
- Next.js 16 App Router, strict TypeScript, Server Components by default,
  Tailwind/shadcn primitives, typed Supabase SSR factories.
- Product content is database-owned Provider data; the browser never supplies
  identity or authorization decisions.

## Binding decisions

- English and Simplified Chinese are in scope; French remains existing legacy
  support and is not expanded in this task.
- `/` is a public product landing page that leads users to discovery.
- `/providers` owns keyword, category, locality, and page navigation query
  state; the TASK-017 ranking RPC remains the only search authority.
- Filter controls use canonical Provider category/locality values already
  returned by safe server reads; no taxonomy or new business tables are
  invented. If canonical options cannot be loaded, the controls degrade safely.
- Provider cards show approved canonical fields only. Claim actions link to the
  existing authenticated claim workflow and do not approve claims.
- No ratings, popularity, reviews, advertising, AI/vector search, or fake demo
  signals are introduced.

## Scope

In scope: bilingual public home, header/footer and desktop/mobile navigation,
Provider directory search/filter/sort presentation, useful responsive cards,
Provider detail presentation, claim CTA, loading/empty/error states,
accessibility, visual hierarchy, route-preserving locale behavior, and related
tests/docs.

Out of scope: schema changes unless an existing canonical field is genuinely
required (expected none), import/admin redesign, claim approval logic, role or
membership changes, OAuth/password recovery, and Programs, Sessions,
Occurrences, Inventory, Registrations, Payments, CRM, Billing, Reviews, or
Messaging.

## Schema, migrations, constraints, functions, triggers

No migration, generated-type change, function, or trigger is planned. Existing
TASK-017 search RPC and Provider constraints remain authoritative.

## Grants, RLS, and authorization

Use existing active-only Provider RLS and least-privilege grants. Public pages
must use the existing server boundary; claim links may require authentication,
but no client-provided user/provider identity is trusted. Do not add a
service-role client or platform/provider role semantics.

## Modules, routes, and APIs

- Update `src/app/page.tsx` public landing experience.
- Update `src/app/providers/page.tsx` directory controls and result cards.
- Update `src/app/providers/[slug]/page.tsx` detail hierarchy and claim CTA.
- Update shared AppShell/navigation/footer only as needed for public UX.
- Reuse `getPublicProviders`, `getPublicProviderBySlug`, and existing claim
  route/action contracts; no new public API is required.

## Validation and error handling

Normalize repeated/oversized query parameters to safe defaults. Encode links
with `URLSearchParams`; preserve only safe internal routes. Render localized
loading, empty, not-found, and database-error states without leaking raw
errors, payloads, secrets, or authorization details. Ensure keyboard focus,
semantic landmarks, labels, contrast, and visible focus states.

## Tests and host validation

- Unit/component tests for bilingual strings, query/filter controls, cards,
  claim links, empty/error/loading states, mobile navigation, and accessibility
  semantics.
- Playwright coverage for English and Chinese public journeys, directory
  search/filter, Provider detail and claim CTA, navigation, and mobile viewport.
- Run repository format, lint, typecheck, full tests, build, credential-free
  Playwright, and `git diff --check`; run DB/RLS regressions if touched.
- Validate on the authoritative Windows host where available and distinguish
  host-only results from repository results.

## Product acceptance criteria

- A first-time visitor understands the product purpose and reaches Provider
  discovery from the homepage in one clear action.
- English and Simplified Chinese public pages have complete, natural labels,
  navigation, search/filter controls, state messages, metadata, and claim CTA;
  no raw English placeholder remains in Chinese UI.
- Search, category/locality filters, sorting/ranking, and pagination remain
  usable together and preserve state through navigation.
- Cards and details expose enough canonical context—name, category/locality,
  description when present, website when present, and claim entry point—while
  never exposing raw import/provenance or inactive data.
- Layout is visually coherent, readable, keyboard usable, and functional at
  desktop and mobile widths without horizontal overflow or clipped controls.
- Loading, no-results, not-found, and failure states are understandable and
  offer a useful next action; the local demo can be shown without credentials
  for public journeys.

## Security checklist

- [ ] No secrets, real env files, raw provider imports, or private metadata in
      rendered output.
- [ ] No client identity or role is trusted for public rendering.
- [ ] No service-role/admin application client or hosted mutation.
- [ ] Internal links and query state are safely encoded.
- [ ] Existing RLS and active-only visibility remain intact.

## Documentation

Update the public Provider/product UX documentation and i18n documentation if
behavior or supported public routes change. Record unresolved business rules as
`TODO-BUSINESS-RULE`; do not invent taxonomy semantics.

## Definition of Done

The bilingual public homepage, navigation, directory, Provider detail, claim
entry, responsive states, accessibility behavior, tests, docs, and required
validation are complete; implementation remains uncommitted; and
`pilot.ps1 ready-for-review -Task 18` is invoked and verified. Do not update
`PROJECT_STATE.md`, commit, tag, close, or start TASK-019.

## Reviewer focus

Check bilingual completeness, product clarity, visual hierarchy, card/detail
usefulness, mobile behavior, keyboard/accessibility semantics, search/filter
journey continuity, claim CTA correctness, safe state handling, no raw/private
data exposure, no later-domain scope creep, and local demo usability.
