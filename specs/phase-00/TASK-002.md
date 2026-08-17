# Elumi360 — TASK-002 Environment Configuration & Runtime Configuration Foundation

**Task ID:** TASK-002  
**Phase:** Phase 00 — Engineering Foundation  
**Status:** READY FOR DEVELOPMENT  
**Depends on:** TASK-001 — Repository Foundation (APPROVED)  
**Repository root:** `C:\Elumi360`  
**Canonical specification path:** `C:\Elumi360\specs\phase-00\TASK-002.md`

---

## 1. Objective

Establish a safe, typed, testable, cross-environment configuration foundation for Elumi360.

TASK-002 must give all later modules a single, predictable way to:

- understand the current Elumi360 deployment environment;
- read server-side configuration safely;
- validate configuration with Zod;
- distinguish framework/runtime environment from product deployment environment;
- derive an application base URL without hard-coding production domains;
- prevent accidental client exposure of server secrets;
- document local, test, preview, staging, and production configuration;
- ensure `.env` files and real secrets cannot be committed accidentally;
- support Windows local development, GitHub Actions Linux CI, and future Vercel deployments.

This task is **configuration infrastructure only**.

It must **not** integrate Supabase, Stripe, OpenAI, Resend, Twilio, authentication, database access, payments, email, SMS, AI APIs, or any other business service.

---

## 2. Engineering Principles

### 2.1 Fail clearly, not mysteriously

Invalid configuration should produce a concise error that identifies the invalid **variable name and reason**, without printing secret values.

Bad:

```text
Something went wrong.
```

Also bad:

```text
STRIPE_SECRET_KEY=sk_live_...
```

Good:

```text
Invalid environment configuration:
- APP_BASE_URL: must be a valid absolute URL
- ELUMI_ENV: expected local | test | preview | staging | production
```

### 2.2 No premature required secrets

TASK-002 must **not** make future service variables globally required.

Do **not** introduce requirements such as:

```text
SUPABASE_SERVICE_ROLE_KEY
STRIPE_SECRET_KEY
OPENAI_API_KEY
RESEND_API_KEY
TWILIO_AUTH_TOKEN
```

Those variables must be introduced by the task that actually implements each integration.

A repository foundation must remain buildable before those services exist.

Future service-specific configuration should extend this foundation using feature-specific schemas.

### 2.3 Server configuration must stay server-only

Any variable that is not explicitly intended for browser delivery must remain server-only.

The server environment module must be protected from accidental Client Component imports.

Use the supported Next.js server-only boundary mechanism, e.g.:

```ts
import "server-only";
```

If the marker package is not already resolvable in the current Next.js setup, add the official `server-only` package. Do not create a fake local replacement.

### 2.4 `NEXT_PUBLIC_*` means public

Any future variable prefixed with:

```text
NEXT_PUBLIC_
```

must be treated as public information that may be included in browser JavaScript.

Never put secrets, service-role keys, private API keys, signing keys, database credentials, tokens, or internal-only values behind `NEXT_PUBLIC_`.

TASK-002 currently requires **zero mandatory browser environment variables**.

Do not create public variables merely to demonstrate the mechanism.

### 2.5 Do not misuse `NODE_ENV`

Do not manually redefine Next.js/Node's `NODE_ENV` as:

```text
local
preview
staging
```

`NODE_ENV` remains framework-controlled and uses the conventional values:

```text
development
test
production
```

Elumi360 deployment semantics use a separate variable:

```text
ELUMI_ENV
```

---

## 3. Supported Elumi360 Environments

Define:

```ts
type ElumiEnvironment =
  | "local"
  | "test"
  | "preview"
  | "staging"
  | "production";
```

| Value | Meaning |
|---|---|
| `local` | Developer machine |
| `test` | Automated tests |
| `preview` | Non-production deploy / PR preview |
| `staging` | Stable pre-production environment or designated staging preview branch |
| `production` | Live customer-facing environment |

`staging` must not require provisioning custom deployment infrastructure in TASK-002. It may later be implemented using a designated preview branch with an explicit `ELUMI_ENV=staging`.

---

## 4. Environment Resolution Rules

Create a pure, testable resolver.

Recommended precedence:

1. Explicit `ELUMI_ENV`
2. Vercel deployment metadata where available
3. Test runtime
4. Local fallback

Conceptually:

```text
if ELUMI_ENV exists:
    validate and use it
else if VERCEL_ENV == "production":
    production
else if VERCEL_ENV == "preview":
    preview
else if VERCEL_ENV == "development":
    local
else if NODE_ENV == "test":
    test
else:
    local
```

Important:

A local:

```bash
npm run build
```

must not automatically be classified as Elumi360 `production` merely because Next.js uses `NODE_ENV=production` while building.

A real self-hosted production environment outside Vercel must explicitly set:

```text
ELUMI_ENV=production
```

---

## 5. Core Environment Variables

### 5.1 `ELUMI_ENV`

Purpose: explicitly override/determine Elumi360 deployment environment.

Allowed:

```text
local
test
preview
staging
production
```

Required: No.  
Exposure: Server-only.

Example:

```text
ELUMI_ENV=local
```

### 5.2 `APP_BASE_URL`

Purpose: canonical server-side application origin for future absolute callback URLs, email links, webhook metadata, canonical URLs, OAuth redirects, and server-side link generation.

Format: absolute `http://` or `https://` URL.

Examples:

```text
http://localhost:3000
https://elumi360.com
```

Required: No for local development.  
Exposure: Server-only.

Resolution should support:

1. explicit `APP_BASE_URL`;
2. Vercel system URL where available;
3. local fallback.

Recommended behavior:

```text
APP_BASE_URL
    ↓
VERCEL_PROJECT_PRODUCTION_URL / VERCEL_URL as applicable
    ↓
http://localhost:${PORT || 3000}
```

When converting a Vercel hostname to a URL, normalize it to:

```text
https://<hostname>
```

Do not expose this as `NEXT_PUBLIC_APP_BASE_URL`.

### 5.3 `LOG_LEVEL`

Purpose: stable logging configuration boundary without implementing a logging platform.

Allowed:

```text
debug
info
warn
error
```

Required: No.  
Default: `info`  
Exposure: Server-only.

TASK-002 does not implement structured logging infrastructure.

---

## 6. Vercel System Variables

The resolver may read Vercel-provided system variables such as:

```text
VERCEL_ENV
VERCEL_URL
VERCEL_PROJECT_PRODUCTION_URL
```

These are platform inputs, not Elumi360-owned variables.

Do not add them to `.env.example` as if the developer must manually configure them.

Document them in `docs/ENVIRONMENT.md`.

Do not fake `VERCEL_ENV` globally in local development.

---

## 7. Target File Structure

Prefer:

```text
src/
  config/
    env/
      schema.ts
      resolve.ts
      server.ts
      errors.ts
      types.ts
      __tests__/
        schema.test.ts
        resolve.test.ts

docs/
  ENVIRONMENT.md

.env.example
.gitignore
README.md
AGENTS.md
.github/
  workflows/
    ci.yml
```

Do **not** create a barrel file that accidentally exports server-only configuration into client-safe modules.

Avoid:

```ts
// src/config/env/index.ts
export * from "./server";
export * from "./client";
```

Prefer direct imports:

```ts
import { serverEnv } from "@/config/env/server";
```

---

## 8. Module Responsibilities

### 8.1 `types.ts`

Define stable environment-related TypeScript types, or infer them from Zod when that is cleaner.

### 8.2 `schema.ts`

Must be a pure module.

Responsibilities:

- define Zod schemas;
- validate explicit Elumi360-owned inputs;
- expose pure parsing helpers;
- contain no browser-specific code;
- avoid direct side effects;
- avoid direct `process.env` reads when that harms testability.

Conceptual schema:

```ts
const elumiEnvironmentSchema = z.enum([
  "local",
  "test",
  "preview",
  "staging",
  "production",
]);

const logLevelSchema = z.enum([
  "debug",
  "info",
  "warn",
  "error",
]);

const rawServerEnvSchema = z.object({
  ELUMI_ENV: elumiEnvironmentSchema.optional(),
  APP_BASE_URL: z.string().url().optional(),
  LOG_LEVEL: logLevelSchema.optional(),

  NODE_ENV: z.string().optional(),
  PORT: z.string().optional(),

  VERCEL_ENV: z.string().optional(),
  VERCEL_URL: z.string().optional(),
  VERCEL_PROJECT_PRODUCTION_URL: z.string().optional(),
});
```

Use the idiomatic Zod API for the installed stable version.

Do not validate the entire operating-system `process.env` using `.strict()` because it necessarily contains unrelated variables.

Parse only the keys Elumi360 needs.

### 8.3 `resolve.ts`

Contain pure resolution logic.

Recommended interfaces:

```ts
export function resolveEnvironment(input: RawEnvironment): ElumiEnvironment
export function resolveBaseUrl(input: RawEnvironment): URL
```

Also resolve log level.

### 8.4 `errors.ts`

Provide concise formatting for validation errors.

Requirements:

- identify field names;
- identify validation reason;
- do not include secret values;
- do not serialize all of `process.env`;
- do not log environment variable values automatically.

A dedicated error type is preferred if it improves clarity.

### 8.5 `server.ts`

Must be explicitly server-only:

```ts
import "server-only";
```

Responsibilities:

- select only required keys from `process.env`;
- pass them to pure parser/resolver;
- expose a typed immutable configuration object.

Target shape may resemble:

```ts
export const serverEnv = Object.freeze({
  environment,
  baseUrl,
  logLevel,
});
```

Consumers should not repeatedly access arbitrary raw `process.env`.

---

## 9. Browser/Public Configuration Policy

TASK-002 documents the browser-variable pattern but does not invent unnecessary `NEXT_PUBLIC_*` values.

Rules:

1. Browser-safe variables must start with `NEXT_PUBLIC_`.
2. Secrets must never use `NEXT_PUBLIC_`.
3. Client-side public variable references must be statically analyzable by Next.js.
4. Do not dynamically access future public keys like `process.env[key]` in client code.
5. Do not expose the server environment object to Client Components.
6. Do not serialize server configuration wholesale into React props.
7. Add a separate client/public env module only when the first real browser environment variable is introduced.

Document these rules in `docs/ENVIRONMENT.md` and `AGENTS.md`.

---

## 10. `.env.example`

Target:

```dotenv
# Elumi360 core runtime configuration.
# Copy to .env.local for local development when overrides are needed.
# Never place real secrets in this file.

ELUMI_ENV=local
APP_BASE_URL=http://localhost:3000
LOG_LEVEL=info
```

Do not add future service keys before their integration task.

---

## 11. `.gitignore`

Ensure real `.env` variants remain ignored while `.env.example` remains commit-eligible.

Preferred:

```gitignore
.env*
!.env.example
```

Preserve:

```gitignore
next-env.d.ts
```

Expected:

```bash
git check-ignore -v .env.local
```

=> ignored.

```bash
git check-ignore -v .env.production
```

=> ignored.

`.env.example` must remain commit-eligible.

---

## 12. Local Development Behavior

Normal local development must work without `.env.local`.

The following must remain valid:

```bash
npm run dev
npm run build
```

with no external-service credentials.

Default local resolution:

```text
environment = local
baseUrl = http://localhost:${PORT || 3000}
logLevel = info
```

---

## 13. Required Unit Tests

### Environment resolution

1. explicit `ELUMI_ENV=local` → `local`
2. explicit `ELUMI_ENV=test` → `test`
3. explicit `ELUMI_ENV=preview` → `preview`
4. explicit `ELUMI_ENV=staging` → `staging`
5. explicit `ELUMI_ENV=production` → `production`
6. invalid explicit environment → failure
7. `VERCEL_ENV=production` → `production`
8. `VERCEL_ENV=preview` → `preview`
9. `VERCEL_ENV=development` → `local`
10. `NODE_ENV=test` with no override → `test`
11. local Next production build semantics do not automatically imply live Elumi360 production

### Base URL resolution

12. explicit valid `APP_BASE_URL` wins
13. invalid `APP_BASE_URL` fails clearly
14. Vercel production hostname resolves to HTTPS
15. Vercel preview hostname resolves to HTTPS
16. missing deploy URL falls back to localhost
17. `PORT` is respected where appropriate
18. malformed port values are handled predictably

### Logging

19. valid explicit log level works
20. missing log level defaults to `info`
21. invalid log level fails

### Security/error behavior

22. error identifies invalid variable name
23. error does not dump entire `process.env`
24. error does not unnecessarily echo supplied values

Prefer pure-function tests over global environment mutation.

---

## 14. CI Requirements

Existing TASK-001 GitHub Actions must remain intact.

CI continues to run:

```text
npm ci
format check
lint
typecheck
unit tests
production build
Playwright Chromium installation
browser E2E
```

TASK-002 must not reintroduce Windows process-management logic.

Recommended:

- unit test step: `ELUMI_ENV=test` if needed;
- build/E2E step: non-production `ELUMI_ENV=preview` and `APP_BASE_URL=http://127.0.0.1:3100` if needed.

Do not set:

```text
NODE_ENV=staging
NODE_ENV=preview
```

Do not add real secrets to workflow YAML.

---

## 15. Vercel Environment Model

### Development

Local machine. Use `ELUMI_ENV=local` or fallback.

### Preview

Vercel non-production branch/PR deployment. Resolve from `VERCEL_ENV=preview` unless explicitly overridden.

### Staging

Supported conceptually but no infrastructure provisioning in TASK-002.

A designated staging branch may later use:

```text
ELUMI_ENV=staging
```

### Production

Vercel production resolves from `VERCEL_ENV=production`.

Non-Vercel production explicitly sets:

```text
ELUMI_ENV=production
```

---

## 16. Documentation

Create:

```text
docs/ENVIRONMENT.md
```

It must explain:

- purpose of environment configuration;
- `NODE_ENV` vs `VERCEL_ENV` vs `ELUMI_ENV`;
- supported environments;
- current variables;
- server-only exposure;
- `.env.local` workflow;
- `.env.example`;
- Vercel mapping;
- optional staging approach;
- public `NEXT_PUBLIC_*` policy;
- secret handling;
- troubleshooting;
- how future integrations extend configuration.

Include a table:

| Variable | Server/Public | Required | Default | Purpose |
|---|---|---:|---|---|
| `ELUMI_ENV` | Server | No | resolved | Elumi deployment environment |
| `APP_BASE_URL` | Server | No | derived | Server application origin |
| `LOG_LEVEL` | Server | No | `info` | Logging verbosity |

---

## 17. README Update

Add a concise Environment Configuration section linking to `docs/ENVIRONMENT.md`.

---

## 18. AGENTS.md Update

Add these AI-agent rules:

1. Never commit `.env`, `.env.local`, or real secrets.
2. Never place secrets in `NEXT_PUBLIC_*`.
3. Never print raw `process.env`.
4. Never add a required third-party key before its integration task.
5. Use the typed environment boundary instead of scattered `process.env`.
6. Do not redefine `NODE_ENV`.
7. When adding an integration, add only required variables, docs, validation, examples, and tests.
8. Server secrets remain server-only.
9. Never weaken validation just to make CI pass.
10. Never invent production values.

---

## 19. Dependency Changes

Add:

```text
zod
```

as a runtime dependency using:

```bash
npm install zod
```

Commit resulting `package-lock.json` changes.

Do not change unrelated dependency versions.

Use Next.js-supported `import "server-only"`; add the small official marker dependency only if required by this repo.

---

## 20. Security Requirements

TASK-002 must ensure:

- no real secrets in Git;
- no secrets in `.env.example`;
- no secrets in tests;
- no secrets in CI YAML;
- no secrets in docs;
- no raw `process.env` logging;
- no client import of server env;
- no `NEXT_PUBLIC_` secrets;
- no globally required future integration credentials;
- no Windows ACL workarounds;
- no generated secrets committed.

---

## 21. Out of Scope

Do **not** implement:

- Supabase SDK/database/migrations;
- authentication;
- Stripe / Stripe Connect;
- OpenAI;
- Resend;
- Twilio;
- Google Maps/geocoding;
- email/SMS delivery;
- payment webhooks;
- OAuth;
- provider/parent functionality;
- feature flag platform;
- logging vendor;
- analytics vendor;
- Sentry;
- Redis/queues;
- Docker/Kubernetes/Terraform/Vault/AWS Secrets Manager;
- native mobile configuration.

---

## 22. Validation Commands

From `C:\Elumi360`:

```bash
npm run format:check
npm run lint
npm run typecheck
npm test
npm run build
```

All PASS.

Then existing local E2E workflow:

Terminal 1:

```bash
npm run dev:e2e
```

Terminal 2:

```bash
npm run test:e2e
```

Expected: 2 browser tests PASS.

Stop Terminal 1 with Ctrl+C.

Then:

```bash
npm run build
```

must PASS again.

No Windows process cleanup code may be reintroduced.

---

## 23. Manual Environment Checks

```bash
git check-ignore -v .env.local
git check-ignore -v .env.production
git status --short
```

`.env.local` and `.env.production` must be ignored.

`.env.example` must remain commit-eligible.

No real `.env` file may be staged.

---

## 24. Acceptance Criteria

- **AC-001** Zod installed as runtime dependency.
- **AC-002** Typed model supports local/test/preview/staging/production.
- **AC-003** No nonstandard `NODE_ENV` values.
- **AC-004** Explicit valid `ELUMI_ENV` overrides auto-detection.
- **AC-005** Vercel preview maps to preview.
- **AC-006** Vercel production maps to production.
- **AC-007** Test runtime can resolve to test.
- **AC-008** Local `next build` does not automatically mean Elumi360 production.
- **AC-009** Valid explicit `APP_BASE_URL` accepted.
- **AC-010** Invalid base URL fails clearly.
- **AC-011** Vercel hostname can derive HTTPS origin.
- **AC-012** Local base URL fallback works.
- **AC-013** `LOG_LEVEL` validated; default `info`.
- **AC-014** Server env boundary protected from Client Components.
- **AC-015** No unnecessary mandatory `NEXT_PUBLIC_*` variables.
- **AC-016** No secret exposure to browser config.
- **AC-017** Secret-free `.env.example` exists.
- **AC-018** Real `.env*` ignored while `.env.example` remains commit-eligible.
- **AC-019** `next-env.d.ts` ignore rule preserved.
- **AC-020** `docs/ENVIRONMENT.md` complete.
- **AC-021** README updated.
- **AC-022** AGENTS secret/config rules updated.
- **AC-023** Meaningful env unit tests.
- **AC-024** Validation errors do not dump env or secret values.
- **AC-025** `npm run build` passes with no third-party credentials.
- **AC-026** format/lint/typecheck/unit pass.
- **AC-027** TASK-001 browser E2E remains green.
- **AC-028** Build after local E2E passes.
- **AC-029** Linux CI build + browser E2E preserved.
- **AC-030** No premature service/business integrations.

---

## 25. Definition of Done

TASK-002 is DONE only when:

1. AC-001 through AC-030 pass;
2. Developer reports no blocker;
3. independent Reviewer reviews implementation;
4. Reviewer returns `APPROVE`;
5. quality gates are green;
6. no real secret appears in diff;
7. TASK-003 has not started.

---

## 26. Developer Agent Prompt

You are the Developer Agent for Elumi360 TASK-002.

Repository root:

```text
C:\Elumi360
```

Canonical task specification:

```text
C:\Elumi360\specs\phase-00\TASK-002.md
```

TASK-001 is complete and independently APPROVED.

Before changing code:

1. verify `git rev-parse --show-toplevel` resolves to `C:/Elumi360`;
2. read the complete TASK-002 specification;
3. inspect the existing repository;
4. preserve approved TASK-001 architecture;
5. do not start TASK-003.

Implement TASK-002 exactly as a configuration-foundation task.

Core requirements:

- add Zod environment validation;
- add typed `local | test | preview | staging | production` resolution;
- keep `NODE_ENV` framework-controlled;
- use `ELUMI_ENV` for Elumi360 deployment semantics;
- support Vercel preview/production detection;
- add typed `APP_BASE_URL` resolution;
- add `LOG_LEVEL` validation;
- keep server env server-only;
- do not invent mandatory public env variables;
- do not add future service credentials;
- update `.env.example`;
- ignore `.env*` but keep `.env.example` commit-eligible;
- preserve `next-env.d.ts` ignore behavior;
- create `docs/ENVIRONMENT.md`;
- update README and AGENTS.md;
- add meaningful unit tests;
- preserve GitHub Actions and browser E2E.

Security:

- never print raw `process.env`;
- never put secrets behind `NEXT_PUBLIC_`;
- never commit real secrets;
- never add secrets to CI;
- do not create production credentials;
- do not weaken validation to make tests pass.

Do not modify:

- E2E architecture unless a tiny compatibility change is genuinely required;
- Windows process management;
- Node/Next.js/Playwright versions;
- Supabase/Stripe/OpenAI/Resend/Twilio integrations;
- business functionality.

Run all required gates.

At completion report:

1. files created;
2. files modified;
3. dependencies added;
4. final environment model;
5. resolution precedence;
6. `.env.example` summary;
7. `.gitignore` behavior;
8. tests added;
9. format;
10. lint;
11. typecheck;
12. unit;
13. build;
14. local browser E2E;
15. build-after-E2E;
16. CI impact;
17. security review;
18. AC-001 through AC-030 PASS/FAIL;
19. known issues.

Do not mark complete if any acceptance criterion fails.

Do not begin TASK-003.

---

## 27. Reviewer Focus for Later Independent Review

Reviewer should specifically inspect:

- stray `process.env` access outside the intended config boundary;
- secrets under `NEXT_PUBLIC_*`;
- Zod validation that runs too early and breaks clean builds;
- local build incorrectly classified as production;
- Preview vs Production mapping;
- `.env.example` accidentally ignored;
- `.env.local` accidentally trackable;
- secret values in validation errors;
- unnecessary future integration variables;
- server env importability from Client Components;
- tests mutating `process.env` without restoration;
- CI workflow secrets;
- regressions to TASK-001 E2E/build behavior.

Reviewer must not implement changes during the first review pass.

---

## 28. Expected Outcome

Future server code can depend on a stable contract such as:

```ts
import { serverEnv } from "@/config/env/server";

serverEnv.environment;
serverEnv.baseUrl;
serverEnv.logLevel;
```

without each module inventing its own parsing of `process.env`.

Future integration tasks extend this pattern with service-specific validated server-only configuration.

The repository remains fully buildable with no Supabase, Stripe, OpenAI, Resend, or Twilio credentials.
