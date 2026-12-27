# Elumi360

Elumi360 connects families with local classes, camps, and activities. The repository includes public discovery, accounts, provider operations, administration and in-progress marketplace workflows.

## 发布工作区

从 [项目概览](docs/PROJECT_OVERVIEW.md) 查看当前范围。发布前核对 [审计](reports/PROJECT_AUDIT.md)、[质量基线](reports/TEST_REPORT.md)、[上线清单](docs/LAUNCH_CHECKLIST.md) 和 [任务明细](tasks/BACKLOG.md)。下文各 TASK 说明保留其交付时的上下文。

## Requirements

- Node.js 24 Active LTS
- npm

## Installation

```bash
npm install
cp .env.example .env.local
```

## Local Development

```bash
npm run dev
```

Open <http://localhost:3000>.

## Testing

```bash
npm test
```

For local browser E2E tests on Windows, use two terminals:

```bash
# Terminal 1
npm run dev:e2e

# Terminal 2
npm run test:e2e
```

The local Playwright command assumes the development server is already running at `http://127.0.0.1:3100`. Stop that server manually with `Ctrl+C` when finished.

GitHub Actions runs the authoritative production E2E lifecycle on Linux with `npm run test:e2e:ci`.

## Supabase Local Development

TASK-003 provides the Supabase client and local CLI foundation without authentication or business tables. On this 8 GB Windows development machine, the default local profile intentionally excludes currently unused high-resource services so the stack remains reliable. Podman is the current Docker-compatible runtime.

```bash
npm run supabase:start
npm run supabase:status
npm run db:reset
npm run db:lint
npm run db:types
npm run supabase:stop
```

On Windows, run `cd /d C:\Elumi360` first, then create or update the ignored `.env.local` manually with the local API URL and public key reported by `npm run supabase:status`. See [`docs/SUPABASE.md`](./docs/SUPABASE.md) for the reduced profile, Podman/WSL port-forwarding troubleshooting, migration, seed, generated-types, Studio, and troubleshooting workflows.

## Authentication Local Development

TASK-019 provides server-mediated Google OAuth, email/password authentication, complete password recovery, SSR cookies, Next.js 16 `proxy.ts`, and protected account/admin routes. For local authentication, keep email confirmations disabled and run the application plus local Supabase stack as documented in [`docs/AUTHENTICATION.md`](./docs/AUTHENTICATION.md). With the app running on port 3100, run `npm run test:e2e:auth`; this workflow is separate from the credential-free default E2E suite and creates its test account through the normal sign-up form. Reset the local database afterward with `npm run db:reset`. OAuth provider configuration and credential-dependent admin/claim flows remain local/host validation concerns.

## Profiles Local Development

TASK-005 adds a private owner-only profile with an optional display name at `/account/profile`. Read the schema, grants, RLS, trigger, and separate validation workflows in [`docs/PROFILES.md`](./docs/PROFILES.md). Local profile validation uses only public Supabase configuration:

```bash
npm run db:reset
npm run db:lint
npm run db:types
npm run test:profiles:rls
npm run test:e2e:profiles
```

The profile workflow does not add an admin client, service-role key, email-change flow, roles, or business identity models. Reset local state after integration tests; do not run these commands against a hosted project.

## Quality

```bash
npm run format:check
npm run lint
npm run typecheck
npm run build
```

## Environment

Environment configuration is typed and server-only. Copy `.env.example` to `.env.local` for local overrides; `.env.local` is ignored and must never contain committed secrets. See [`docs/ENVIRONMENT.md`](./docs/ENVIRONMENT.md) for supported environments, URL resolution, logging configuration, Vercel behavior, and future integration rules. No third-party service credentials are required by TASK-002.

## Architecture

Elumi360 uses a Modular Monolith: one Next.js App Router application and one deployment unit, with domain modules inside `src/modules`. V1 does not use microservices. Routing stays in `src/app`; future domain flow should generally be UI → action/controller → domain service → repository → database, without over-abstracting simple code.

## Documentation

See [`/docs`](./docs), [`/specs`](./specs), and [`AGENTS.md`](./AGENTS.md).
