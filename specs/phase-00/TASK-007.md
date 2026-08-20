# Elumi360 — TASK-007 UI System Foundation

**Task ID:** TASK-007
**Phase:** Phase 00 — Engineering Foundation
**Status:** READY FOR DEVELOPMENT
**Depends on:** TASK-006 — Role Framework
**Pilot range:** TASK-007 through TASK-010; TASK-011 must not start.

## Objective

Establish the reusable, accessible Elumi360 UI system and application shell on
the existing Next.js App Router, Tailwind CSS, and shadcn/ui foundation.

## Architectural baseline

Preserve the modular monolith, Server Components by default, strict TypeScript,
existing auth/profile/authorization boundaries, typed environment layer, and
current dependency set unless a clearly necessary UI dependency is justified.
Routes stay in `src/app`; reusable UI is in `src/components`; domain-specific
components remain in their modules.

## Binding decisions

- Use semantic CSS custom properties for surface, text, border, accent, status,
  focus, and spacing/radius conventions; light theme is the supported product
  theme, with dark preference support retained as a non-business visual mode.
- Use one shared application shell with responsive header/navigation/footer;
  public and authenticated shells compose the same primitives.
- Navigation is limited to existing routes: home, sign in/sign up, account, and
  account profile. No future business navigation is implied.
- Loading, empty, error, and skeleton patterns are shared presentation
  primitives. They do not define domain behavior or data-fetching policy.
- Do not add i18n, business models, billing, admin UI, or new credentials.

## Scope

- Design tokens and global typography/focus/selection conventions.
- Shared `Button`, `Input`, `Label`, `Card`, `Badge`, `Skeleton`, and status
  presentation primitives where justified by existing screens.
- Responsive `AppShell`, header/navigation, footer, and public/authenticated
  shell composition.
- Refactor existing home, auth, account, and profile screens onto the shared
  system without changing authentication or profile behavior.
- App and account loading/error boundaries and a reusable empty-state pattern.
- Unit/component tests and credential-free Playwright coverage for shell,
  navigation, responsive no-overflow, and accessible landmarks.
- Update UI documentation and current task specification.

## Out of scope

Provider, Family, marketplace, admin, CRM, inventory, registration, payments,
i18n, localization, server authorization changes, database schema/migrations,
new routes beyond existing foundation routes, and production/hosted mutation.

## Schema, migrations, RLS, and grants

None. TASK-007 must not create or alter database objects or generated database
types. Existing RLS/auth boundaries remain unchanged.

## Modules, routes, and APIs

Shared UI belongs under `src/components/ui` and `src/components/shared`.
Existing routes remain the only product routes. Add only Next.js UI convention
files (`loading.tsx`, `error.tsx`) where needed; no API or Server Action is
owned by this task.

## Validation and tests

Run the repository gates: `npm run format:check`, `npm run lint`,
`npm run typecheck`, `npm test`, `npm run build`, `npm run test:e2e:ci`, and
`git diff --check`. On the authoritative host also run the applicable local
Next/Playwright workflow; no Supabase schema work is expected for this task.
Tests must cover primitive variants/accessibility, shell landmarks and links,
error/loading renderability, and regression behavior for existing auth/profile
screens.

## Authorization and security checklist

No client state is an authorization boundary. Preserve server-side claims,
safe redirects, server actions, RLS, secret boundaries, and existing forms.
Do not log sensitive data, add secrets, use a service-role client, or turn
decorative UI into a security control.

## Acceptance Criteria

1. Existing public, auth, account, and profile routes use a coherent responsive
   shell and shared primitives.
2. Header, navigation, main content, and footer are semantic and keyboard
   accessible at 375px, 768px, and 1440px without horizontal overflow.
3. Tokens and focus/status conventions are documented and used consistently.
4. Shared loading, empty, error, and skeleton patterns exist and render safely.
5. Existing auth/profile behavior and server authorization are unchanged.
6. All required validation passes.

## Definition of Done

Implementation, tests, documentation, and this spec are uncommitted and
review-ready; no unrelated files or later-task functionality are changed.

## Developer rules

Use existing dependencies, preserve strict typing, prefer semantic HTML and
Server Components, avoid speculative abstractions, and record any unresolved
business decision as `TODO-BUSINESS-RULE`.

## Reviewer focus

Check route behavior and auth boundaries, responsive accessibility, token
consistency, primitive API quality, absence of product-scope creep, and full
validation evidence.
