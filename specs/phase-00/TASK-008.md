# Elumi360 — TASK-008 Internationalization Foundation

**Task ID:** TASK-008
**Phase:** Phase 00 — Engineering Foundation
**Status:** READY FOR DEVELOPMENT
**Depends on:** TASK-007 — UI System Foundation
**Pilot range:** TASK-007 through TASK-010; TASK-011 must not start.

## Objective

Establish a reusable multilingual foundation integrated with the existing
Next.js App Router without coupling translation infrastructure to future
Provider, Family, marketplace, or CRM domains.

## Dependencies and architectural baseline

Preserve the modular monolith, Next.js 16 App Router, strict TypeScript, Server
Components by default, TASK-007 shell/primitives, existing auth/profile/
authorization boundaries, typed environment configuration, safe redirects, and
the current dependency set unless a necessary dependency is justified. No
database schema or Supabase change is owned by this task.

## Binding decisions

- Supported locales are `en` (default) and `fr` (pilot-supported alternate).
- URLs remain locale-neutral. Locale resolution uses the signed-free,
  non-sensitive `elumi_locale` preference cookie, then `Accept-Language`, then
  `en`; unsupported values fail closed to `en`.
- The locale preference cookie is not an identity, authorization, or security
  signal. It is set only by a server action after runtime validation.
- Translation resources are typed, static modules under `src/lib/i18n` and
  are domain-neutral. Missing keys fail clearly during development/tests and do
  not silently become arbitrary user text.
- Server Components resolve locale and messages on the server. Client
  components receive translated strings as props; no client-side global locale
  authority is introduced.
- Language switching preserves the current safe internal pathname and uses a
  normal server redirect. External/open redirect targets are rejected.
- `Intl.DateTimeFormat`, `Intl.NumberFormat`, and `Intl.ListFormat` are the
  formatting boundary; no date/currency library is added. Currency defaults to
  CAD for formatting examples only and does not define payment behavior.
- Metadata uses the resolved locale for title/description and `html[lang]`.

## Scope

- Supported-locale type, validation, defaulting, cookie/Accept-Language
  resolution, and translation lookup.
- Typed English/French resource structure for current foundation shell,
  authentication, account/profile, status, and metadata copy.
- Server action and accessible language switch control.
- Server/client translation boundary helpers.
- Locale-aware date, number, currency, and list formatting helpers.
- Root metadata and document language integration.
- Refactor existing foundation screens to use translations without changing
  their auth, profile, authorization, or redirect behavior.
- Unit tests, credential-free E2E coverage, documentation, and this spec.

## Out of scope

Provider, Family, Program, CRM, marketplace, provider-managed translations,
machine/AI translation, locale-specific business models, database locale
columns, user profile locale persistence, authentication changes, new business
routes, billing/payments, and production/hosted mutation.

## Schema, migrations, RLS, and grants

None. No migration, generated database type, RLS policy, grant, or Supabase
client change is permitted for TASK-008.

## Modules, routes, actions, and APIs

Localization infrastructure belongs in `src/lib/i18n`. Shared switch UI may
live in `src/components/shared`. Existing `src/app` route files remain light.
The locale switch is a server action, not a public API route. Existing route
paths remain stable and existing auth return-path sanitization is reused.

## Validation and tests

Run `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm test`,
`npm run build`, `npm run test:e2e:ci`, and `git diff --check`. Tests must cover
locale parsing/fallback, resource key completeness, formatting conventions,
safe switch redirects, server/client boundaries, localized metadata/document
language, and existing route/auth regressions. E2E must switch language and
verify the current foundation shell in both locales without credentials.

## Authorization and security checklist

Never use locale or cookie values for authorization. Validate cookie and header
values against the supported-locale model. Preserve `auth.getClaims()`, RLS,
safe internal redirects, server-only secrets, and existing server actions. Do
not log cookies, tokens, credentials, or personal data. Do not accept an
arbitrary redirect destination from the browser.

## Acceptance Criteria

1. `en` and `fr` are typed, validated, documented, and resolved deterministically.
2. Existing foundation routes render localized shell/auth/account copy while
   preserving route behavior and authorization boundaries.
3. Language switching is accessible, server-validated, persistent for the
   request flow, and safe against open redirects.
4. Server/client translation boundaries and Intl formatting helpers are clear
   and tested.
5. Localized metadata and `html[lang]` reflect the resolved locale.
6. All required validation passes.

## Definition of Done

Implementation, tests, documentation, and this spec are uncommitted and
review-ready; no database changes, credentials, later-task functionality, or
unrelated refactors are included.

## Developer rules

Use existing dependencies, preserve strict typing and Server Components, avoid
translation keys for future domains, do not duplicate locale state in client
storage, and record unresolved business decisions as `TODO-BUSINESS-RULE`.

## Reviewer focus

Check deterministic locale fallback, resource completeness, metadata and
`html[lang]`, switch safety/accessibility, Intl behavior, auth/redirect
preservation, client/server boundaries, and absence of domain-scope creep.
