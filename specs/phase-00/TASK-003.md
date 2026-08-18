# Elumi360 — TASK-003 Supabase Foundation

**Task ID:** TASK-003  
**Phase:** Phase 00 — Engineering Foundation  
**Status:** READY FOR DEVELOPMENT  
**Depends on:** TASK-002 — Environment Configuration & Runtime Configuration Foundation (APPROVED + COMMITTED)  
**Next task:** TASK-004 — Authentication  
**Repository root:** `C:\Elumi360`  
**Canonical specification path:** `C:\Elumi360\specs\phase-00\TASK-003.md`

---

# 1. Objective

Establish the Supabase foundation for Elumi360 without implementing authentication or business data models.

TASK-003 must provide:

- current Supabase JavaScript dependencies;
- a browser Supabase client factory;
- a server Supabase client factory for Next.js App Router;
- typed Supabase public configuration integrated with TASK-002;
- Supabase CLI as a project-pinned development dependency;
- a committed local Supabase project under `supabase/`;
- migration workflow;
- seed workflow;
- local database reset/lint/status scripts;
- generated database TypeScript types;
- reproducible local Supabase development;
- documentation and AI-agent rules;
- tests for configuration and client-factory boundaries.

TASK-003 must deliberately stop before:

- sign-up;
- sign-in;
- sign-out;
- session refresh proxy;
- protected routes;
- profiles;
- roles;
- business tables;
- RLS policies for business data;
- admin/service-role clients;
- hosted Supabase project linking/deployment.

---

# 2. Current Architectural Baseline

Elumi360 currently uses:

- Next.js App Router;
- React;
- strict TypeScript;
- Tailwind CSS;
- shadcn/ui;
- Vitest + React Testing Library;
- Playwright;
- GitHub Actions Linux CI;
- typed runtime configuration from TASK-002;
- modular-monolith repository structure.

TASK-003 must preserve all approved TASK-001 and TASK-002 behavior.

---

# 3. Supabase Package Strategy

Install as runtime dependencies:

```text
@supabase/supabase-js
@supabase/ssr
```

Install Supabase CLI as a project-scoped dev dependency:

```text
supabase
```

Use npm.

Recommended commands:

```bash
npm install @supabase/supabase-js @supabase/ssr
npm install --save-dev --save-exact supabase
```

The Supabase CLI version should be pinned for reproducible local workflows.

Do not install or use deprecated packages such as:

```text
@supabase/auth-helpers-nextjs
@supabase/auth-helpers-react
```

Do not introduce a second database client library or ORM in TASK-003.

Do not introduce:

```text
Prisma
Drizzle
Kysely
pg
postgres.js
```

The system of record for TASK-003 is Supabase/Postgres via Supabase tooling.

---

# 4. API Key Model

Supabase's current public application key model uses:

```text
Publishable key
```

For hosted projects this commonly looks like:

```text
sb_publishable_...
```

TASK-003 must use a publishable/public key for both:

- browser client;
- request-scoped server SSR client acting as the current user.

Do **not** introduce:

```text
SUPABASE_SECRET_KEY
SUPABASE_SERVICE_ROLE_KEY
service_role
sb_secret_...
```

into application configuration.

Reason:

An elevated secret/service-role key bypasses normal RLS protections and is not required for TASK-003.

Admin/elevated clients are explicitly out of scope.

---

# 5. Required Environment Variables

TASK-003 introduces the first real browser-visible runtime configuration.

Add:

```text
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
```

These values are intentionally public.

They must never contain elevated server secrets.

---

## 5.1 `NEXT_PUBLIC_SUPABASE_URL`

Purpose:

Supabase project API origin.

Valid examples:

```text
http://127.0.0.1:54321
https://example-project.supabase.co
```

Requirements:

- must be an absolute URL;
- only `http:` or `https:` accepted;
- validation occurs before constructing a Supabase client;
- error identifies variable name;
- error must not dump all environment variables.

---

## 5.2 `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`

Purpose:

Public Supabase application key.

Hosted deployments should use the current publishable key.

Local Supabase CLI may expose a local public/anon-style key from `supabase status`; that local development key may populate this variable even if its token format does not begin with `sb_publishable_`.

Therefore:

Do not validate only by the `sb_publishable_` prefix.

Validation should require:

- string;
- trimmed;
- non-empty;
- sensible minimum length.

Do not echo the full value in validation errors.

---

# 6. Build-Safety Requirement

TASK-002 intentionally kept the repository buildable without third-party credentials.

TASK-003 must preserve that property for routes that do not use Supabase.

Therefore:

**Do not perform eager module-level validation that makes `npm run build` fail merely because Supabase variables are absent while no current route uses Supabase.**

Preferred behavior:

```text
create Supabase client
        ↓
read public configuration
        ↓
validate required Supabase values
        ↓
construct client
```

Not:

```text
import any environment module
        ↓
immediately throw because Supabase env is missing
        ↓
entire unrelated build fails
```

This changes later when an application route genuinely requires Supabase.

---

# 7. Public Environment Boundary

Extend TASK-002 with a client-safe/public configuration module.

Preferred structure:

```text
src/
  config/
    env/
      public.ts
```

This module:

- must contain only browser-safe variables;
- must not import `server-only`;
- must not export server configuration;
- must use statically analyzable direct references for Next.js public environment variables;
- must validate lazily when requested;
- must not dynamically index browser env names.

Good:

```ts
process.env.NEXT_PUBLIC_SUPABASE_URL
process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
```

Avoid client-side patterns such as:

```ts
process.env[key]
```

Target API may resemble:

```ts
export function getSupabasePublicConfig() {
  return {
    url,
    publishableKey,
  };
}
```

Exact naming may differ if existing TASK-002 conventions suggest a cleaner name.

---

# 8. Environment Schema Integration

Extend the existing TASK-002 Zod model rather than creating a disconnected validation system.

Requirements:

- preserve `ELUMI_ENV`;
- preserve `APP_BASE_URL`;
- preserve `LOG_LEVEL`;
- add a focused schema for Supabase public inputs;
- maintain safe error formatting;
- do not add Supabase secret variables.

The public config schema must be independently unit-testable.

---

# 9. Supabase Client File Structure

Preferred structure:

```text
src/
  lib/
    supabase/
      client.ts
      server.ts
      __tests__/
        client.test.ts
        server.test.ts

  types/
    database.types.ts
```

Do not create a broad barrel file that makes server-only modules easy to import accidentally.

Avoid:

```ts
// src/lib/supabase/index.ts
export * from "./client";
export * from "./server";
```

Prefer direct imports:

```ts
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
```

and:

```ts
import { createSupabaseServerClient } from "@/lib/supabase/server";
```

---

# 10. Browser Client

Implement a browser client factory using:

```text
@supabase/ssr
createBrowserClient
```

Target behavior:

```ts
export function createSupabaseBrowserClient() {
  const config = getSupabasePublicConfig();

  return createBrowserClient<Database>(
    config.url,
    config.publishableKey,
  );
}
```

Use the generated `Database` type when available.

Requirements:

- no secret key;
- no server-only import;
- no hard-coded hosted project URL;
- no hard-coded API key;
- no auth UI;
- no automatic test query;
- no singleton complexity unless demonstrably necessary;
- no unrelated state-management library.

---

# 11. Server Client

Implement an App Router server client factory using:

```text
@supabase/ssr
createServerClient
```

and Next.js:

```text
cookies()
```

The server module must begin with:

```ts
import "server-only";
```

Since current Next.js uses asynchronous dynamic APIs, use:

```ts
const cookieStore = await cookies();
```

not synchronous legacy access.

Use only the current SSR cookie adapter pattern based on:

```text
getAll
setAll
```

Do not implement deprecated adapter methods:

```text
get
set
remove
```

The server factory should conceptually resemble:

```ts
export async function createSupabaseServerClient() {
  const cookieStore = await cookies();
  const config = getSupabasePublicConfig();

  return createServerClient<Database>(
    config.url,
    config.publishableKey,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet, /* current package parameters if any */) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options);
            });
          } catch {
            // Server Components cannot always write cookies.
            // TASK-004 will implement the auth/session refresh proxy.
          }
        },
      },
    },
  );
}
```

The exact function signature must follow the installed `@supabase/ssr` TypeScript types.

Do not suppress unrelated errors broadly.

The catch block should be limited to the known cookie-write context.

---

# 12. Authentication Boundary

TASK-003 creates SSR-compatible clients but does **not** implement authentication.

Do not add:

```text
login page
signup page
logout action
password reset
email confirmation
OAuth
magic link
protected routes
auth callback route
session refresh proxy
user redirects
auth guards
getUser/getClaims page logic
```

Do not create:

```text
proxy.ts
middleware.ts
```

for Supabase Auth in TASK-003.

That belongs to TASK-004.

The server cookie adapter is preparation only.

---

# 13. Admin Client Boundary

Do not create:

```text
admin.ts
service-role.ts
supabaseAdmin
createAdminClient
```

Do not configure elevated keys.

Future privileged server operations require a separate task and explicit authorization design.

---

# 14. Local Supabase CLI

Initialize a local Supabase project at repository root using the project-scoped CLI.

From:

```text
C:\Elumi360
```

use:

```bash
npx supabase init
```

Expected committed root:

```text
supabase/
```

Do not initialize Supabase in:

```text
src/
specs/
docs/
```

The Supabase project must belong at repository root.

---

# 15. Container Runtime Requirement

Local Supabase requires a Docker-compatible container runtime.

On Windows, Docker Desktop is an acceptable development runtime.

TASK-003 must not:

- install Docker silently;
- alter system virtualization settings;
- change Windows security settings;
- run privileged workarounds.

Before local stack validation, check that the container runtime is available.

Examples:

```bash
docker version
```

and:

```bash
npx supabase --version
```

If Docker is unavailable, report the prerequisite clearly.

Do not fake local-stack validation.

---

# 16. Supabase Directory

Expected structure after TASK-003:

```text
supabase/
  config.toml
  seed.sql
  migrations/
    .gitkeep
  .gitignore
```

Exact generated files may vary by current CLI version.

Preserve legitimate CLI-generated configuration.

Commit:

```text
supabase/config.toml
supabase/seed.sql
supabase/migrations/
```

Do not commit CLI transient state.

Examples of transient/local state that must remain ignored:

```text
supabase/.temp/
supabase/.branches/
```

Use the CLI-generated `.gitignore` where appropriate.

---

# 17. `config.toml`

Use `npx supabase init` to generate the baseline.

Do not hand-author a fake configuration from memory if the current CLI can generate it.

Review `config.toml`.

Requirements:

- project ID should clearly identify Elumi360/local project;
- default local ports should remain unless an actual conflict exists;
- seed enabled;
- seed path references `seed.sql`;
- no real hosted credentials;
- no OAuth secrets;
- no production API keys;
- no third-party auth provider configuration;
- no premature Auth behavior customization.

Do not change Auth email/password policy in TASK-003.

---

# 18. Migrations Strategy

TASK-003 establishes an imperative SQL migration workflow.

Canonical directory:

```text
supabase/migrations/
```

New schema changes later must be created using:

```bash
npx supabase migration new <descriptive_name>
```

Do not make untracked schema changes only through Studio.

If a developer experiments in Studio, the final change must be captured in migrations before review.

---

# 19. No Business Migration Yet

TASK-003 must **not** create business tables just to prove migrations work.

Do not create:

```text
profiles
users
providers
locations
programs
sessions
occurrences
inventory
families
students
orders
payments
reviews
```

TASK-004 handles Authentication.

TASK-005 handles Profiles.

The migrations directory may be empty except for a committed placeholder such as:

```text
.gitkeep
```

if no legitimate schema migration exists yet.

Do not create meaningless SQL purely to produce a timestamped file.

---

# 20. Seed Foundation

Create:

```text
supabase/seed.sql
```

Seed files are data-only.

TASK-003 currently has no business tables, so `seed.sql` should intentionally contain comments only.

Example intent:

```sql
-- Elumi360 local development seed.
-- TASK-003 intentionally contains no business seed rows.
-- Add deterministic INSERT statements as schemas are introduced.
-- Do not add DDL here; schema belongs in migrations.
```

Do not insert fake users.

Do not seed `auth.users`.

Authentication test-user creation belongs to TASK-004 or later testing infrastructure.

---

# 21. Database Reset Workflow

Provide a canonical local reset command.

Recommended npm script:

```json
"db:reset": "supabase db reset --local"
```

A reset must:

- recreate local database state;
- apply all committed migrations;
- apply seed after migrations;
- produce the same result repeatedly.

Never point this script at a linked/remote project.

Use explicit `--local` for destructive/reset operations.

---

# 22. Database Lint Workflow

Provide:

```json
"db:lint": "supabase db lint --local --fail-on error"
```

or the closest correct syntax supported by the installed current CLI.

Purpose:

- detect actual schema errors;
- return non-zero for errors;
- avoid failing the task solely on non-blocking warnings unless the warning reflects a real issue.

Do not lint a hosted project in TASK-003.

---

# 23. Local Supabase Scripts

Add clear npm scripts, preferably:

```json
"supabase:start": "supabase start",
"supabase:stop": "supabase stop",
"supabase:status": "supabase status",
"db:reset": "supabase db reset --local",
"db:lint": "supabase db lint --local --fail-on error",
"db:migration:new": "supabase migration new",
"db:types": "supabase gen types typescript --local > src/types/database.types.ts"
```

If needed, append Prettier to `db:types`:

```text
&& prettier --write src/types/database.types.ts
```

Use the simplest cross-platform implementation.

Do not add a custom process manager.

Do not write hundreds of lines of Node/PowerShell to control Docker or Supabase.

---

# 24. Local Stack Workflow

Document the normal local workflow.

Start:

```bash
npm run supabase:start
```

Inspect:

```bash
npm run supabase:status
```

Reset:

```bash
npm run db:reset
```

Lint:

```bash
npm run db:lint
```

Generate types:

```bash
npm run db:types
```

Stop:

```bash
npm run supabase:stop
```

Do not use:

```text
--linked
```

during TASK-003.

---

# 25. Local App Environment

After:

```bash
npm run supabase:start
```

the CLI prints local connection information.

For local application use, the developer may create an ignored:

```text
.env.local
```

based on `.env.example`.

Typical:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<local-public-key-from-supabase-status>
```

Important:

Current local CLI output may label the public key as an `anon key`.

That local public key can be used as the value of:

```text
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
```

for local development.

Do not copy the local:

```text
service_role key
```

into application public configuration.

---

# 26. `.env.example`

Extend the TASK-002 example.

It should remain secret-free.

Recommended shape:

```dotenv
# Elumi360 core runtime configuration.
ELUMI_ENV=local
APP_BASE_URL=http://localhost:3000
LOG_LEVEL=info

# Supabase public application configuration.
# Local URL is the default Supabase CLI API endpoint.
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321

# Obtain the local public/anon key from:
# npm run supabase:status
# Hosted environments should use the project's Publishable key.
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
```

Do not put:

```text
service role
secret key
database password
JWT secret
```

in `.env.example`.

---

# 27. Generated Database Types

Create:

```text
src/types/database.types.ts
```

from the local database using the Supabase CLI.

Use:

```bash
npm run db:types
```

The file is generated output.

Do not hand-write it.

Do not manually "improve" generated names.

Use it in browser/server Supabase client generics.

The file should remain committed so application typechecking does not require a running database.

---

# 28. Generated Type Rules

Update `AGENTS.md`:

- never manually edit `src/types/database.types.ts`;
- after migration changes, run local reset;
- then regenerate types;
- review generated diff;
- commit migration and generated types together;
- never infer database shape by hand if generated types are available.

---

# 29. RLS Policy Rule for Future Tasks

No business table is created in TASK-003.

Nevertheless add an engineering rule:

> Any future table exposed through Supabase Data API must be reviewed for Row Level Security and least-privilege access in the same task that creates the table.

Do not create a table and defer security indefinitely.

This rule becomes especially important beginning with profile/business schema tasks.

---

# 30. No Hosted Project Requirement

TASK-003 must be fully implementable using local Supabase.

Do not require:

```text
Supabase organization
Supabase project ref
Supabase access token
database password
hosted API keys
```

Do not run:

```bash
supabase login
supabase link
supabase db push
```

as part of TASK-003.

Hosted environment provisioning is a separate deployment concern.

---

# 31. No Remote Mutation

Developer Agent must not mutate any hosted Supabase project during TASK-003.

Forbidden:

```text
db push --linked
db reset --linked
migration repair --linked
remote SQL execution
remote seed
```

This protects against accidental production/staging changes.

---

# 32. Database Types and Empty Schema

Because TASK-003 intentionally has no business tables, generated public-schema types may be minimal.

That is expected.

Do not add fake tables merely to make generated types look substantial.

---

# 33. Supabase Client Tests

Add meaningful unit tests.

Browser factory tests should verify:

- public URL is passed;
- publishable key is passed;
- `createBrowserClient` is called;
- missing URL fails clearly;
- missing key fails clearly;
- invalid URL fails;
- no secret variable is required.

Use mocks rather than making network requests.

---

# 34. Server Factory Tests

Server factory tests should verify:

- `createServerClient` is called with public URL and publishable key;
- `cookies()` is awaited;
- `getAll()` delegates to Next cookie store;
- `setAll()` forwards cookie writes when allowed;
- expected write failure in a Server Component context is handled as designed;
- deprecated `get/set/remove` adapter methods are not implemented;
- no elevated key is used.

Do not test Supabase package internals.

Do not make real authentication calls.

---

# 35. Public Environment Tests

Extend TASK-002 tests with:

1. valid local Supabase URL accepted;
2. valid hosted HTTPS URL accepted;
3. missing Supabase URL fails on config request;
4. invalid scheme fails;
5. missing publishable key fails;
6. whitespace-only key fails;
7. local legacy-style public token format accepted;
8. hosted `sb_publishable_...` format accepted;
9. server secret variable is not part of public config;
10. validation error does not dump all environment variables.

---

# 36. No Eager Credential Validation Regression

Add a test or structural verification that:

```bash
npm run build
```

still succeeds with no `.env.local` and no Supabase credentials, provided no application route invokes a Supabase client.

This is deliberate.

Do not "fix" it by adding fake Supabase credentials to CI.

---

# 37. App Health Endpoint

Do not change:

```text
/api/health
```

to require a database connection.

TASK-001 health remains an application-process health check.

A DB readiness endpoint may be added later if operational requirements justify it.

Do not leak Supabase URL/key/status through health responses.

---

# 38. Homepage

Do not modify the homepage to query Supabase solely for TASK-003 validation.

Do not add demo tables.

Do not add a "Supabase connected" UI badge.

TASK-003 validation belongs in tests and local CLI workflow.

---

# 39. Git Ignore Rules

Preserve TASK-002 environment ignore rules.

Ensure:

```text
.env.local
.env.production
.env.test
```

remain ignored.

Ensure:

```text
.env.example
```

remains commit-eligible.

Ensure Supabase transient directories are ignored.

Do not ignore:

```text
supabase/config.toml
supabase/seed.sql
supabase/migrations/
src/types/database.types.ts
```

---

# 40. Documentation

Create:

```text
docs/SUPABASE.md
```

It must explain:

- why Elumi360 uses Supabase;
- package choices;
- publishable vs secret key;
- why TASK-003 has no secret/admin client;
- local prerequisite (Docker-compatible runtime);
- CLI installation model;
- start/status/reset/lint/type-generation/stop commands;
- local `.env.local` setup;
- hosted publishable key setup conceptually;
- migrations workflow;
- seed workflow;
- generated types;
- no Dashboard-only schema changes;
- no hosted link/push in TASK-003;
- boundary with TASK-004 Authentication;
- future RLS rule;
- troubleshooting.

---

# 41. README Update

Add a concise Supabase Local Development section.

Do not copy the entire detailed document.

Include:

```text
npm run supabase:start
npm run supabase:status
npm run db:reset
npm run db:lint
npm run db:types
npm run supabase:stop
```

Link to:

```text
docs/SUPABASE.md
```

---

# 42. AGENTS.md Update

Add rules for AI coding agents:

1. Never use a Supabase secret/service-role key in browser code.
2. Never create an admin client unless a task explicitly requires it.
3. Never use deprecated Supabase auth-helper packages.
4. Use `@supabase/ssr` for Next.js browser/server SSR client infrastructure.
5. Use only current `getAll/setAll` cookie adapter APIs.
6. Do not implement Authentication before TASK-004.
7. Do not create business tables before their owning task.
8. Every schema change must be represented by a migration.
9. Do not treat Dashboard-only edits as source of truth.
10. Seed files contain data, not schema DDL.
11. Never seed production credentials or real personal information.
12. Regenerate database types after migrations.
13. Never manually edit generated database types.
14. Never run destructive database commands against linked/remote projects without an explicit task and environment confirmation.
15. Future Data API tables require explicit RLS review.
16. Never expose the local Supabase stack to external/public traffic.

---

# 43. Package Script Naming

Prefer clear names and keep them stable.

Target:

```text
supabase:start
supabase:stop
supabase:status
db:reset
db:lint
db:migration:new
db:types
```

Do not overload:

```text
npm test
npm run build
```

with automatic Docker/Supabase startup.

Existing fast quality gates must remain fast.

---

# 44. Existing GitHub Actions CI

Preserve the approved TASK-002 / TASK-001 CI architecture.

Default CI should continue to run:

```text
npm ci
format
lint
typecheck
unit tests
build
Playwright install
browser E2E
```

Do not start the full Supabase Docker stack in the default CI job in TASK-003.

Reason:

No application schema exists yet, so Docker-backed DB CI has little value and increases CI cost/time.

When the first real database schema is introduced, a later task should add migration/RLS database validation to CI.

Do not add fake Supabase public credentials to CI solely to satisfy build.

---

# 45. Local Supabase Validation Is Mandatory

Although Supabase is not added to CI yet, Developer must validate local infrastructure once if the prerequisite container runtime is available.

Required sequence:

```bash
npm run supabase:start
npm run supabase:status
npm run db:reset
npm run db:lint
npm run db:types
npm run supabase:stop
```

If container runtime is unavailable:

- do not claim PASS;
- report BLOCKED BY LOCAL PREREQUISITE;
- do not fake command output.

TASK-003 should not receive final APPROVE until the local stack has been successfully validated at least once.

---

# 46. Local Stack Security

The local Supabase stack is development-only.

Do not:

- expose it through router port forwarding;
- bind it deliberately to public interfaces;
- treat local credentials as production credentials;
- use local database contents as production backup;
- reuse local secret/service-role credentials in hosted environments.

---

# 47. Migration Naming

Future migration names must be descriptive.

Good:

```text
create_profiles
add_provider_slug
create_program_sessions
```

Bad:

```text
update
fix
test
new_sql
migration1
```

Use the CLI timestamp naming convention.

---

# 48. Seed Determinism

Future seed data should be deterministic and safe to reapply after reset.

Prefer:

- fixed UUIDs when references need stability;
- explicit insert order;
- development-only fake data;
- no personal production data.

TASK-003 seed remains comment-only.

---

# 49. Types Generation Workflow

Canonical sequence after a future schema change:

```text
create migration
        ↓
supabase db reset --local
        ↓
supabase db lint --local
        ↓
generate TypeScript types
        ↓
run application tests/typecheck
        ↓
review migration + type diff together
```

Document this exact mental model.

---

# 50. Error Handling

Supabase configuration errors should be clear.

Good:

```text
Invalid Supabase public configuration:
- NEXT_PUBLIC_SUPABASE_URL: required
```

Bad:

```text
Failed
```

Also bad:

```text
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=eyJhbGci...
```

Do not include the full key in errors.

---

# 51. No Network Calls in Unit Tests

Vitest unit tests must not depend on:

```text
localhost Supabase
hosted Supabase
internet access
Docker
```

Mock client constructors.

Local Supabase CLI validation is separate from unit tests.

---

# 52. Client Naming

Avoid ambiguous generic imports such as multiple modules each exporting only:

```ts
createClient
```

Prefer descriptive names:

```ts
createSupabaseBrowserClient
createSupabaseServerClient
```

This reduces AI-generated import mistakes later.

---

# 53. Server Client Lifetime

The server client must be request-scoped.

Do not create one module-global server client that captures one request's cookies.

Good:

```text
request
  → await createSupabaseServerClient()
  → client tied to current cookie store
```

Bad:

```text
module import
  → global Supabase server client
  → reused across users
```

---

# 54. Browser Client Lifetime

TASK-003 does not require a complex singleton.

A factory is sufficient.

Do not introduce:

- React Context;
- Zustand;
- Redux;
- dependency injection frameworks

just to hold the Supabase client.

---

# 55. Cookie Write Behavior

Next.js Server Components can read cookies but cannot always modify them during rendering.

The server client's `setAll()` implementation may therefore contain the narrow official-style guarded write behavior.

TASK-004 will introduce the request Proxy/session-refresh lifecycle.

Do not compensate in TASK-003 with custom middleware.

---

# 56. Deprecated Pattern Ban

Search repository and ensure no imports from:

```text
@supabase/auth-helpers-nextjs
@supabase/auth-helpers-react
```

Also ensure no cookie adapter uses only legacy individual methods:

```text
get(name)
set(name)
remove(name)
```

Use current bulk:

```text
getAll()
setAll()
```

---

# 57. Service-Role Ban

Search repository for:

```text
SERVICE_ROLE
service_role
SUPABASE_SECRET_KEY
sb_secret_
```

Documentation may mention these only as explicit forbidden/security concepts.

Application configuration/code must not contain them.

---

# 58. Generated Types Are Source-Controlled

`src/types/database.types.ts` must be committed.

Do not put it in `.gitignore`.

This allows:

```text
npm ci
npm run typecheck
npm run build
```

without starting Supabase.

---

# 59. No Direct Database Connection String

TASK-003 must not introduce:

```text
DATABASE_URL
POSTGRES_URL
SUPABASE_DB_URL
```

to application runtime configuration.

The app currently communicates through Supabase Data/Auth APIs.

Direct Postgres connectivity may be evaluated later if required.

---

# 60. No Storage Foundation Yet

Do not create:

```text
Storage bucket
image bucket
avatar bucket
document bucket
```

Storage requirements belong to the feature that needs them.

---

# 61. No Edge Functions Yet

Do not create:

```text
supabase/functions/*
```

unless `supabase init` creates an empty tooling structure that is harmless.

No Edge Function implementation in TASK-003.

---

# 62. No Realtime Yet

Do not add Realtime subscriptions, channels, presence, or broadcasts.

Later product modules can add them if a real use case exists.

---

# 63. No SQL Extension Speculation

Do not enable Postgres extensions merely because they might be useful later.

Examples:

```text
pgvector
postgis
pg_cron
pg_net
```

Each extension must have a concrete owning feature/task.

---

# 64. No Database Naming Debate

Use the Supabase-managed local Postgres project.

Do not create separate databases for every module.

Elumi360 remains a modular monolith with one application data platform.

---

# 65. Quality Gates

From:

```text
C:\Elumi360
```

run:

```bash
npm run format:check
npm run lint
npm run typecheck
npm test
npm run build
```

All must PASS without requiring `.env.local`.

---

# 66. Existing Browser E2E Regression

Use the approved local two-terminal workflow.

Terminal 1:

```bash
npm run dev:e2e
```

Terminal 2:

```bash
npm run test:e2e
```

Expected:

```text
2 tests PASS
```

Stop dev server with Ctrl+C.

Then:

```bash
npm run build
```

must PASS.

Do not reintroduce automatic Windows process termination.

---

# 67. Supabase Local Validation

With Docker/container runtime running:

```bash
npm run supabase:start
```

Expected:

- local stack starts;
- command exits normally;
- API endpoint available;
- Studio endpoint available.

Then:

```bash
npm run supabase:status
```

Expected:

- status reports local stack running.

Do not paste full local keys into completion report.

Redact key values.

---

# 68. Reset Validation

Run:

```bash
npm run db:reset
```

Expected:

- local DB resets;
- committed migrations apply;
- `seed.sql` executes;
- no unexpected business tables are created.

Run a second time if necessary to confirm repeatability.

---

# 69. Database Lint Validation

Run:

```bash
npm run db:lint
```

Expected:

- no schema errors;
- non-zero exit only for configured blocking conditions.

Report warnings separately.

---

# 70. Database Type Generation Validation

Run:

```bash
npm run db:types
```

Expected:

```text
src/types/database.types.ts
```

exists and typechecks.

Then:

```bash
npm run typecheck
```

must PASS.

Do not manually patch the generated file after generation.

---

# 71. Supabase Stop Validation

Run:

```bash
npm run supabase:stop
```

Expected:

- local Supabase project stops cleanly.

Do not use:

```text
--all
--no-backup
```

unless specifically required and understood.

TASK-003 should use ordinary project stop behavior.

---

# 72. Environment Ignore Validation

Run:

```bash
git check-ignore -v .env.local
git check-ignore -v .env.production
git check-ignore -v .env.test
git check-ignore -v .env.example
```

Expected:

- real env files ignored;
- `.env.example` not ignored.

No `.env.local` should be staged.

---

# 73. Supabase Transient Ignore Validation

Inspect:

```bash
git status --short
```

after local stack use.

Ensure transient Supabase CLI state is not staged.

Do not broadly ignore the entire:

```text
supabase/
```

directory.

---

# 74. Secret Scan

Search repository for likely sensitive configuration.

At minimum inspect:

```text
sb_secret_
SERVICE_ROLE
service_role
SUPABASE_SECRET_KEY
SUPABASE_SERVICE_ROLE_KEY
postgresql://
```

Legitimate documentation warnings are allowed.

No real hosted secret/connection string may be committed.

---

# 75. Package Verification

Verify:

```bash
npm ls @supabase/supabase-js @supabase/ssr
npm ls supabase
```

All installed and resolvable.

CLI:

```bash
npx supabase --version
```

must run.

Do not use beta CLI unless the task explicitly justifies it.

---

# 76. Documentation Accuracy

Commands documented in README and `docs/SUPABASE.md` must match actual `package.json` scripts.

Do not document commands that do not exist.

Do not claim hosted project deployment is configured.

---

# 77. CI Preservation

Inspect:

```text
.github/workflows/ci.yml
```

Verify existing build/E2E remains.

Do not add:

```text
SUPABASE_SECRET_KEY
SUPABASE_SERVICE_ROLE_KEY
```

to workflow env/secrets.

Do not require a hosted Supabase project for CI.

---

# 78. TASK-002 Boundary Preservation

Preserve:

```text
ELUMI_ENV
APP_BASE_URL
LOG_LEVEL
```

No regression.

Do not move all env logic back to arbitrary `process.env` accesses.

Public Supabase env is a deliberate extension of the config boundary.

---

# 79. Process.env Policy

After TASK-003:

- TASK-002 server config may read server env;
- TASK-003 public config may directly read the two required `NEXT_PUBLIC_*` values for Next.js static replacement;
- arbitrary feature files should not read raw `process.env`.

Supabase client modules should consume the typed public config boundary.

---

# 80. Failure Behavior

If someone calls:

```ts
createSupabaseBrowserClient()
```

without required Supabase public config:

- fail immediately;
- error explains missing variable name;
- no network call occurs.

Same principle for server client construction.

---

# 81. No Connectivity Check at Import Time

Do not perform:

```text
SELECT
auth request
REST request
fetch to Supabase
```

on module import.

Importing client factory code must be side-effect free.

---

# 82. No Retry Infrastructure

Do not add retry libraries, circuit breakers, caching layers, queues, or network health monitors.

TASK-003 is client/bootstrap infrastructure only.

---

# 83. Local Development Documentation for Windows

Include explicit Windows-friendly sequence:

```bat
cd /d C:\Elumi360
npm run supabase:start
npm run supabase:status
```

Then create/update ignored `.env.local` manually using the reported local API URL and public key.

Do not automate secret extraction into `.env.local`.

Reason:

Automated scripts that rewrite env files can accidentally overwrite developer configuration.

---

# 84. Local Studio

Document that local Supabase Studio may be used for inspection during development.

However:

Studio edits are not the final source of truth for schema.

Schema changes must be represented by migrations.

---

# 85. Database Migration Workflow Documentation

Document:

```text
1. npm run supabase:start
2. npm run db:migration:new -- <name>
3. edit generated migration SQL
4. npm run db:reset
5. npm run db:lint
6. npm run db:types
7. npm run typecheck
8. review migration + generated type diff
```

TASK-003 itself does not create an application migration.

---

# 86. Seed Workflow Documentation

Document:

```text
migrations first
seed second
```

Seed is for deterministic development/test data.

DDL must stay in migrations.

---

# 87. Acceptance Criteria

## AC-001 — Supabase JS dependency

`@supabase/supabase-js` installed as runtime dependency.

## AC-002 — Supabase SSR dependency

`@supabase/ssr` installed as runtime dependency.

## AC-003 — Supabase CLI dependency

Stable Supabase CLI installed as pinned project dev dependency.

## AC-004 — Deprecated helpers absent

No deprecated `@supabase/auth-helpers-*` dependency/import exists.

## AC-005 — Public URL config

`NEXT_PUBLIC_SUPABASE_URL` supported and validated.

## AC-006 — Publishable key config

`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` supported and validated.

## AC-007 — Secret key absent

No application secret/service-role Supabase key introduced.

## AC-008 — Public config boundary

Browser-safe Supabase configuration is isolated from server secrets.

## AC-009 — Lazy validation

Missing Supabase credentials do not break unrelated build paths.

## AC-010 — Browser factory

Browser Supabase client factory implemented with `createBrowserClient`.

## AC-011 — Server factory

Request-scoped server factory implemented with `createServerClient`.

## AC-012 — Server-only boundary

Server factory protected with `server-only`.

## AC-013 — Async cookies

Server factory uses current async `cookies()` behavior.

## AC-014 — Current cookie adapter

Only current `getAll/setAll` SSR cookie adapter pattern used.

## AC-015 — No auth implementation

No login/signup/logout/session-refresh/protected-route implementation.

## AC-016 — No admin client

No service-role/admin client created.

## AC-017 — Supabase initialized at repo root

`supabase/config.toml` exists under `C:\Elumi360\supabase`.

## AC-018 — Local config safe to commit

No real credentials hardcoded into `config.toml`.

## AC-019 — Migration directory

Canonical `supabase/migrations/` exists and is version controlled appropriately.

## AC-020 — No premature business migration

No business tables introduced.

## AC-021 — Seed file

`supabase/seed.sql` exists and contains no DDL/business seed data yet.

## AC-022 — CLI scripts

Start/stop/status/reset/lint/migration/types scripts exist.

## AC-023 — Local stack starts

`npm run supabase:start` successfully starts the local stack.

## AC-024 — Local status works

`npm run supabase:status` reports running local stack.

## AC-025 — Local reset works

`npm run db:reset` succeeds.

## AC-026 — Local DB lint works

`npm run db:lint` succeeds with no blocking schema error.

## AC-027 — Generated DB types

`src/types/database.types.ts` is generated by CLI and committed.

## AC-028 — Typed clients

Browser/server factories use generated `Database` type.

## AC-029 — Local stack stops

`npm run supabase:stop` succeeds.

## AC-030 — `.env.example`

Supabase public variables documented without secrets.

## AC-031 — Env ignore safety

Real env files remain ignored.

## AC-032 — Unit config tests

Supabase public config has meaningful unit coverage.

## AC-033 — Browser factory tests

Browser factory boundary has meaningful mock-based coverage.

## AC-034 — Server factory tests

Server factory cookie/client boundary has meaningful mock-based coverage.

## AC-035 — No network unit tests

Unit tests do not require running Supabase/internet.

## AC-036 — Documentation

`docs/SUPABASE.md` exists and matches implementation.

## AC-037 — README

README local workflow updated.

## AC-038 — AGENTS rules

Supabase safety/migration/generated-type rules documented.

## AC-039 — Existing env foundation preserved

TASK-002 config behavior remains green.

## AC-040 — Format

`npm run format:check` passes.

## AC-041 — Lint

`npm run lint` passes.

## AC-042 — Typecheck

`npm run typecheck` passes.

## AC-043 — Unit tests

`npm test` passes.

## AC-044 — Production build

`npm run build` passes without `.env.local`.

## AC-045 — Existing browser E2E

TASK-001 browser E2E still passes.

## AC-046 — Build after E2E

Build still passes after documented E2E workflow.

## AC-047 — CI preserved

Existing Linux CI remains functional without hosted Supabase credentials.

## AC-048 — No DB Docker CI yet

Default CI does not unnecessarily launch full Supabase stack in TASK-003.

## AC-049 — No hosted mutation

No Supabase hosted project is linked/pushed/reset.

## AC-050 — TASK-004 not started

Authentication work has not begun.

---

# 88. Definition of Done

TASK-003 is DONE only when:

1. AC-001 through AC-050 pass;
2. local Supabase stack has been genuinely validated once;
3. format/lint/typecheck/unit/build are green;
4. existing Playwright E2E is green;
5. build after E2E is green;
6. no Supabase elevated secret is committed;
7. no hosted Supabase project was mutated;
8. Developer reports no blocker;
9. independent Reviewer returns `APPROVE`;
10. TASK-004 has not started.

If Docker/container runtime is unavailable, report the task as blocked on prerequisite rather than pretending AC-023 through AC-029 passed.

---

# 89. Developer Agent Prompt

You are the Developer Agent for Elumi360 TASK-003.

Repository root:

```text
C:\Elumi360
```

Canonical specification:

```text
C:\Elumi360\specs\phase-00\TASK-003.md
```

TASK-001 and TASK-002 are complete, independently APPROVED, committed, and tagged.

TASK-003 is:

```text
Supabase Foundation
```

TASK-004 is Authentication and must NOT be started.

Before changing code:

1. run:

```bash
git rev-parse --show-toplevel
```

Expected:

```text
C:/Elumi360
```

2. inspect:

```bash
git status --short
```

3. read the entire TASK-003 specification;
4. inspect existing TASK-002 environment architecture;
5. preserve current build/E2E/CI behavior.

Implement only TASK-003.

Core implementation:

- install current stable `@supabase/supabase-js`;
- install current stable `@supabase/ssr`;
- install stable Supabase CLI as a pinned project dev dependency;
- extend typed environment foundation with:
  - `NEXT_PUBLIC_SUPABASE_URL`
  - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`;
- do not add secret/service-role application configuration;
- implement descriptive browser client factory;
- implement descriptive request-scoped server client factory;
- use `server-only` on server factory;
- use async Next.js `cookies()`;
- use current `getAll/setAll` cookie adapter;
- do not implement auth/session proxy;
- run `npx supabase init` at repo root;
- create/retain safe `supabase/config.toml`;
- create comment-only `supabase/seed.sql`;
- establish `supabase/migrations/` with no fake business migration;
- add local DB npm scripts;
- start local Supabase using Docker-compatible runtime;
- validate status/reset/lint;
- generate and commit `src/types/database.types.ts`;
- type browser/server clients using generated `Database`;
- update `.env.example`;
- update README;
- create `docs/SUPABASE.md`;
- update AGENTS.md;
- add mock-based unit tests;
- preserve existing CI without full Supabase Docker startup.

Security requirements:

- never use a Supabase secret/service-role key in app code;
- never put elevated keys under `NEXT_PUBLIC_*`;
- never commit `.env.local`;
- never expose local service-role key;
- never run `supabase link`;
- never run remote `db push/reset`;
- never mutate hosted Supabase;
- never add fake credentials to CI;
- never manually edit generated DB types;
- never create a business table in TASK-003.

Authentication boundary:

Do NOT create:

- login/signup/logout;
- auth callback;
- password reset;
- OAuth;
- protected route;
- auth proxy;
- middleware for Supabase;
- session refresh;
- profiles;
- roles.

Those belong to later tasks.

Local prerequisite:

Check Docker/container runtime.

If unavailable, report the exact prerequisite and do not fabricate local-stack PASS results.

Do not install or reconfigure Docker automatically.

Validation:

Run every quality gate and local Supabase validation required by TASK-003.

At completion report:

1. repository root;
2. git starting state;
3. files created;
4. files modified;
5. dependencies added and versions;
6. CLI version;
7. public environment model;
8. browser client design;
9. server client/cookie design;
10. Supabase directory structure;
11. migration state;
12. seed state;
13. database type generation;
14. npm DB scripts;
15. local Supabase start result;
16. local Supabase status result;
17. local db reset result;
18. db lint result;
19. local Supabase stop result;
20. format result;
21. lint result;
22. typecheck result;
23. unit result;
24. build result;
25. browser E2E result;
26. build-after-E2E result;
27. CI impact;
28. security scan;
29. hosted-project mutation confirmation;
30. AC-001 through AC-050 PASS/FAIL/BLOCKED;
31. known issues.

Do not mark TASK-003 complete if any required acceptance criterion fails.

Do not begin TASK-004.

---

# 90. Independent Reviewer Focus

The Reviewer must independently inspect:

- whether the developer accidentally used legacy/deprecated auth helpers;
- whether secret/service-role keys were introduced;
- whether public config is actually safe for browser exposure;
- whether validation is lazy enough to preserve unrelated builds;
- whether Next.js public env reads are statically analyzable;
- whether server client is request-scoped;
- whether async `cookies()` is used;
- whether cookie adapter uses current `getAll/setAll`;
- whether auth Proxy was prematurely implemented;
- whether `Database` types were genuinely generated;
- whether generated types were manually fabricated;
- whether Supabase CLI was actually pinned;
- whether `config.toml` contains unsafe values;
- whether migrations are source-controlled;
- whether seed contains DDL;
- whether fake business tables were introduced;
- whether local reset/lint were genuinely run;
- whether hosted project commands were used;
- whether README/docs match scripts;
- whether `.env.local` or local keys entered Git;
- whether CI was needlessly made Docker-heavy;
- whether TASK-001/TASK-002 gates regressed.

First review pass is read-only.

---

# 91. Expected Outcome

At the end of TASK-003:

```text
Elumi360 application
        │
        ├── typed public Supabase config
        │
        ├── Browser Supabase client factory
        │
        └── Server Supabase client factory
                    │
                    └── request cookies prepared for TASK-004

Repository
        │
        └── supabase/
             ├── config.toml
             ├── migrations/
             └── seed.sql

Local developer
        │
        ├── supabase:start
        ├── supabase:status
        ├── db:reset
        ├── db:lint
        ├── db:types
        └── supabase:stop
```

But still:

```text
NO authentication
NO profiles
NO roles
NO business tables
NO admin secret client
NO hosted DB mutation
```

That is the intended TASK-003 boundary.
