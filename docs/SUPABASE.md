# Supabase Foundation

TASK-003 establishes Supabase as Elumi360's local and hosted database platform without implementing authentication, business tables, or elevated server operations.

## Package model

The application uses:

- `@supabase/supabase-js` for the typed Supabase client.
- `@supabase/ssr` for browser and Next.js App Router server factories.
- The pinned project-scoped `supabase` CLI for local development and migrations.

Both application factories use the public Supabase URL and publishable key. A publishable key is intentionally browser-visible. No service-role, secret, admin, or direct database client is configured in TASK-003.

## Local prerequisite

Local Supabase requires Docker Desktop or another Docker-compatible container runtime. This Windows development machine uses Podman through its WSL-compatible setup. TASK-003 does not install Docker or Podman, alter virtualization, change security settings, or expose local services publicly.

The machine has 8 GB of RAM, so `npm run supabase:start` intentionally uses a reduced local profile:

```text
supabase start -x realtime,storage-api,imgproxy,mailpit,edge-runtime,logflare,vector,supavisor
```

The excluded services are not used by TASK-003. Storage, Realtime, Edge Runtime, analytics/logging, mail, and connection-pooler services are enabled later by the tasks that own those capabilities.

Windows workflow:

```bat
cd /d C:\Elumi360
npm run supabase:start
npm run supabase:status
```

The status output provides the local API URL and public/anon-style development key. Copy those public values manually into the ignored `.env.local` file:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<local-public-key>
```

Never copy a local service-role key into application configuration or browser code.

## Local commands

```bash
npm run supabase:start
npm run supabase:status
npm run db:reset
npm run db:lint
npm run db:types
npm run supabase:stop
```

`db:reset` uses `--local`, applies committed migrations, and then runs `supabase/seed.sql`. `db:lint` uses the local database and fails on blocking errors. `db:types` generates into a temporary file, formats and validates the successful output, then replaces `src/types/database.types.ts`; if generation or formatting fails, the existing generated file is left untouched. Never manually edit that file.

TASK-003 does not start Supabase automatically from `npm test`, `npm run build`, or the default GitHub Actions job.

## Migrations and seed

Create future migrations with a descriptive name:

```bash
npm run db:migration:new -- create_profiles
```

The workflow is:

1. `npm run supabase:start`
2. `npm run db:migration:new -- <name>`
3. Edit the generated migration SQL.
4. `npm run db:reset`
5. `npm run db:lint`
6. `npm run db:types`
7. `npm run typecheck`
8. Review the migration and generated type diff together.

Migrations are the schema source of truth. Dashboard-only edits must be captured in a migration before review. Seed runs after migrations and is reserved for deterministic development/test data. TASK-003's seed is intentionally comment-only and contains no DDL, users, or business rows.

Any future table exposed through the Supabase Data API requires an explicit Row Level Security and least-privilege review in the same task that creates it.

## Client boundaries

Browser code uses:

```ts
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
```

Server code uses a new request-scoped client:

```ts
import { createSupabaseServerClient } from "@/lib/supabase/server";
```

The server factory is protected by `server-only`, awaits Next.js `cookies()`, and uses only the current `getAll`/`setAll` adapter. TASK-004 owns authentication, session refresh, proxy/middleware, and protected-route behavior.

Public configuration validates lazily when a factory is called. Missing Supabase variables therefore do not break unrelated routes or builds that do not construct a Supabase client.

## Hosted environments

TASK-003 does not require a Supabase organization, project reference, access token, database password, or hosted deployment. Do not run `supabase login`, `supabase link`, `supabase db push`, or linked reset commands as part of this task. Hosted deployments should provide the project's public URL and publishable key through the deployment environment when a later task uses the client.

## Studio and troubleshooting

Local Supabase Studio may be used to inspect local data and services. Studio edits are not the final schema source of truth; represent schema changes in migrations.

On Windows with Podman/WSL, localhost port forwarding can be affected by IPv4/IPv6 binding differences. Verify the local endpoints using `127.0.0.1` for ports `54321` (API), `54322` (database), and `54323` (Studio). If a service is reachable inside the runtime but not from Windows, inspect the runtime's port-forwarding and IPv4/IPv6 bindings using the Podman/WSL documentation and local host diagnostics. Do not add `netsh` rules or machine-specific addresses to application scripts.

- If `supabase:start` cannot run, check that the configured Docker-compatible runtime (Podman through WSL on this machine) is installed and running.
- If the app reports missing configuration, check both public variables in `.env.local`.
- If a key is rejected, use the local public/anon-style key from `supabase status` or a hosted publishable key; do not require an `sb_publishable_` prefix for local development.
- If generated types are stale, reset the local database, lint it, and rerun `npm run db:types`.
