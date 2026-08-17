# Elumi360 Agent Guide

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

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
