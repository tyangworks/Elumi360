# Elumi360 Agent Guide

## Release evidence

The project uses hosted Supabase with GitHub integration. Local stack availability does not establish hosted status. Parents pay providers via Stripe. Elumi360 charges commission under its standard model. The introductory promotion waives platform commission for eligible orders to encourage provider onboarding and trials. Preserve commission support. The 10% code default is not an approved rate. See docs/DECISIONS.md for open terms.

Read docs/PROJECT_OVERVIEW.md and the applicable specification before release work. Track findings in tasks/BACKLOG.md and unresolved product choices as TODO-BUSINESS-RULE in docs/DECISIONS.md. Keep reports tied to a candidate revision. Separate static findings, local runs, CI and owner sign-off. Roadmap entries do not authorize implementation.

## Project Identity

- Project: Elumi360
- Architecture: Modular Monolith
- Frontend: Next.js App Router, React, and TypeScript strict mode
- Primary database: Supabase/PostgreSQL (introduced in TASK-003)

## General Agent Rules

1. Read the current task specification and relevant `/docs` before making changes.
2. Do not modify unrelated modules or invent product functionality.
3. Add dependencies only when they are clearly necessary.
4. Keep new code compatible with TypeScript strict mode and add appropriate tests.
5. Run the relevant quality gates before completing a task.

## No Guessing Rule

Do not invent business rules when a specification is silent. Record unresolved business decisions as `TODO-BUSINESS-RULE` and mention them in the completion report. Technical implementation details may use reasonable engineering judgment.

## Architecture and UI

Keep routing concerns in `src/app`, domain work in `src/modules`, shared UI in `src/components`, and cross-module technical capabilities in `src/lib`. Server Components are the default. Prefer shared UI primitives and accessible semantic HTML.

## Database and Security

All future database schema changes must use new Supabase migrations. Never manually change production schema, modify an executed migration, or drop production data automatically. Do not hardcode secrets, expose private keys to the client, log passwords or payment data, or bypass server-side authorization. RLS is mandatory where applicable.

## Testing and Completion

Important business rules require tests, and bug fixes should include regression coverage. Completion reports must include summary, files changed, dependencies, migrations, tests, commands, acceptance criteria, assumptions, and known issues.

Local Windows E2E tests assume a manually running server: use `npm run dev:e2e` in one terminal and `npm run test:e2e` in another, then stop the server with `Ctrl+C`. CI is the authoritative automated E2E gate and uses Playwright's Linux `webServer` lifecycle through `npm run test:e2e:ci`.

## Environment Configuration Rules

1. Never commit `.env`, `.env.local`, or real secrets.
2. Never place secrets in `NEXT_PUBLIC_*` variables.
3. Never print raw `process.env`.
4. Never add a required third-party key before its integration task.
5. Use the typed environment boundary instead of scattered `process.env` access.
6. Do not redefine `NODE_ENV`; use `ELUMI_ENV` for Elumi360 deployment semantics.
7. When adding an integration, add only its required variables, documentation, validation, examples, and tests.
8. Keep server secrets behind the server-only environment boundary.
9. Never weaken validation merely to make CI pass.
10. Never invent production values.

## Supabase Rules

1. Never use a Supabase secret or service-role key in browser code.
2. Never create an admin client unless a task explicitly requires it.
3. Never use deprecated Supabase auth-helper packages.
4. Use `@supabase/ssr` for Next.js browser/server SSR client infrastructure.
5. Use only current `getAll`/`setAll` cookie adapter APIs.
6. Do not implement Authentication before TASK-004.
7. Do not create business tables before their owning task.
8. Every schema change must be represented by a migration.
9. Do not treat Dashboard-only edits as the source of truth.
10. Seed files contain data, not schema DDL.
11. Never seed production credentials or real personal information.
12. Regenerate database types after migrations.
13. Never manually edit generated database types.
14. Never run destructive database commands against linked or remote projects without an explicit task and environment confirmation.
15. Future Data API tables require explicit RLS review in the owning task.
16. Never expose the local Supabase stack to external or public traffic.

## Authentication Rules

1. Use verified `auth.getClaims()` for server-side identity decisions; never use `getSession()` as proof of identity.
2. Preserve Supabase cookie mutations on both normal Proxy responses and redirects.
3. Sanitize authentication return paths and reject open redirects.
4. Do not expose raw Auth errors, passwords, tokens, cookie values, or token hashes.
5. Do not create roles, RBAC, or business identity modeling outside the owning task.
6. Do not create an admin/service-role client or add OAuth, MFA, or password-reset flows without an owning task.
7. Keep Supabase-dependent authentication E2E separate from default credential-free CI.
8. Never manually edit generated database types.

## Authorization Rules

1. Platform roles are platform-global authorization classifications only.
2. Domain memberships must be modeled by their owning business domain.
3. Never put provider, parent, family, or organization membership into `public.platform_role`.
4. Use verified `auth.getClaims()` identity for server authorization and never trust client-provided identity.
5. Platform-role assignments are database-owned; do not add role authority to Auth metadata, custom JWT claims, or Auth Hooks.
6. Do not introduce role-management UI/API, permission frameworks, role hierarchies, or service-role application clients without an owning task.

## Profiles Rules

1. `profiles.id` is the Supabase Auth user UUID and references `auth.users(id)` with cascade.
2. Do not duplicate Auth email into `public.profiles`.
3. Never accept a profile owner UUID from a client mutation payload; derive it from verified claims.
4. Profiles are private owner-only data in TASK-005, not public directory data.
5. No role, account-type, provider, parent, family, or membership column belongs in Profiles.
6. Every Profiles schema change requires a migration and genuinely regenerated database types.
7. Exposed profile tables require explicit least-privilege grants and RLS; RLS is not a substitute for grants.
8. Review trigger helper privileges and use controlled search paths for security-definer functions.
9. Normal profile CRUD never uses a service-role/admin client.
10. Do not seed `auth.users`; local RLS tests create users through public sign-up only.
11. Keep local RLS/profile E2E workflows separate from credential-free default tests.
12. Do not start the next task.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
