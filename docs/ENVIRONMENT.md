# Environment Configuration

TASK-002 provides the typed, server-only configuration boundary for Elumi360. It validates only the variables owned by the application and leaves future service credentials to the task that introduces each integration.

## Local setup

Copy the example file when local overrides are needed:

```bash
cp .env.example .env.local
```

On Windows, copy the file in Explorer or PowerShell. `.env.local` is ignored by Git. Never commit real secrets or share them in source code, tests, documentation, or CI configuration.

The current variables are:

| Variable       | Server/Public | Required | Default  | Purpose                      |
| -------------- | ------------- | -------: | -------- | ---------------------------- |
| `ELUMI_ENV`    | Server        |       No | resolved | Elumi deployment environment |
| `APP_BASE_URL` | Server        |       No | derived  | Server application origin    |
| `LOG_LEVEL`    | Server        |       No | `info`   | Logging verbosity            |

No mandatory browser environment variables exist in TASK-002. A future browser-safe variable must use the `NEXT_PUBLIC_` prefix and must contain no secret, credential, token, signing key, or private service value.

## Environment names

`NODE_ENV` is controlled by Node.js and Next.js and remains one of `development`, `test`, or `production`. It must not be redefined as `preview`, `staging`, or `local`.

`ELUMI_ENV` is Elumi360's deployment semantic and supports:

| Value        | Meaning                             |
| ------------ | ----------------------------------- |
| `local`      | Developer machine                   |
| `test`       | Automated tests                     |
| `preview`    | Non-production deploy or PR preview |
| `staging`    | Stable pre-production environment   |
| `production` | Live customer-facing environment    |

Environment resolution precedence is:

1. Explicit `ELUMI_ENV`.
2. Vercel metadata: `VERCEL_ENV=production` or `preview`; `development` maps to `local`.
3. `NODE_ENV=test` maps to `test`.
4. Local fallback.

A local Next.js production build still resolves to Elumi360 `local` unless `ELUMI_ENV=production` is explicitly set.

## Application base URL

`APP_BASE_URL` accepts an absolute `http://` or `https://` URL and wins when supplied. When it is absent, Vercel hostnames are normalized to HTTPS:

- Production prefers `VERCEL_PROJECT_PRODUCTION_URL`, then `VERCEL_URL`.
- Preview prefers `VERCEL_URL`, then the project production URL.

Without a deploy hostname, the fallback is `http://localhost:${PORT || 3000}`. Invalid ports must be integers from 1 through 65535.

The typed server boundary is used directly:

```ts
import { serverEnv } from "@/config/env/server";

serverEnv.environment;
serverEnv.baseUrl;
serverEnv.logLevel;
```

Do not repeatedly read arbitrary `process.env` values throughout application modules. Do not export the server environment through a client-safe barrel or serialize it into client props.

## Vercel

Vercel system variables are platform inputs and do not belong in `.env.example`:

- `VERCEL_ENV=production` resolves to Elumi360 `production`.
- `VERCEL_ENV=preview` resolves to `preview`.
- `VERCEL_ENV=development` resolves to `local`.
- `VERCEL_URL` provides a preview deployment hostname.
- `VERCEL_PROJECT_PRODUCTION_URL` provides the production hostname.

Staging is supported as a configuration value without provisioning infrastructure in TASK-002. A designated staging branch may set `ELUMI_ENV=staging`.

## CI and future integrations

GitHub Actions supplies non-secret preview values for its build and browser E2E steps. It does not contain service credentials. Future Supabase, payment, email, SMS, AI, or other integrations must add only their own server-only variables, schema validation, documentation, examples, and tests in their integration task.

## Troubleshooting

- If an explicit environment is invalid, check `ELUMI_ENV` against the five supported values.
- If the base URL is rejected, provide an absolute HTTP or HTTPS URL.
- If a local fallback is rejected, check that `PORT` is numeric and between 1 and 65535.
- If a log setting is rejected, use `debug`, `info`, `warn`, or `error`.

Validation errors identify the variable and reason without printing the supplied value or the rest of `process.env`.
