# Public Alpha readiness

TASK-015 is the final autonomous Public Alpha task. The supported alpha path is
limited to public active Provider browse/search/detail, email/password account
creation and sign-in, authenticated Provider claim submission and pending-claim
visibility, and the platform-admin publication and claim-review operations.

## Security and privacy boundary

Public routes expose only active Provider identity and never expose claim rows,
memberships, imports, raw source payloads, or admin-operation data. Claimant
identity is derived from verified Supabase Auth claims on the server. Admin
operations require the database-owned `admin` platform role both at the server
boundary and inside the database functions. No service-role client is used.

The application applies baseline response hardening headers: content-type
sniffing is disabled, framing is denied, referrers are limited to the origin
boundary, and camera/microphone/geolocation permissions are disabled. The
health endpoint returns only a stable service status and is not cached.

## Environment and deployment prerequisites

- Use the typed public Supabase URL and publishable key configuration described
  in `docs/ENVIRONMENT.md`.
- Never commit `.env`, `.env.local`, service-role keys, passwords, cookies, or
  production values.
- Run migrations through the repository's Supabase migration workflow. Do not
  edit executed migrations or mutate a hosted project from this repository.
- Use HTTPS and the deployment platform's secret/environment boundary for any
  real deployment. The local reduced Supabase profile is for validation only.

## Smoke checks

1. `GET /api/health` returns HTTP 200 with exactly the non-sensitive
   `{ "status": "ok", "service": "elumi360-web" }` contract and
   `Cache-Control: no-store`.
2. `/providers` lists only active Providers; an inactive or unknown slug is
   not publicly readable.
3. Anonymous Provider claim navigation goes to sign-in with an internal return
   path; no claim data appears on public pages.
4. `/account` and `/account/provider-claims` preserve safe authentication
   redirects.
5. `/admin/operations` remains protected and does not become a public route.
6. Baseline security headers are present on application responses.

## Validation matrix

The following is the current evidence record for this readiness review. The
repository gates and the clean-host local Supabase gates were run on
2026-08-20. Podman/WSL was started successfully before the host run, and the
RLS scripts were each run after a clean database reset. No unavailable host
result is represented as a pass.

| Command/gate                            | Evidence                                                                 | Result                |
| --------------------------------------- | ------------------------------------------------------------------------ | --------------------- |
| `npm run format:check`                  | Repository-verified; all files matched Prettier.                         | `REPOSITORY-VERIFIED` |
| `npm run lint`                          | Repository-verified; ESLint completed successfully.                      | `REPOSITORY-VERIFIED` |
| `npm run typecheck`                     | Repository-verified; TypeScript completed successfully.                  | `REPOSITORY-VERIFIED` |
| `npm test`                              | Repository-verified; 44 files and 154 tests passed.                      | `REPOSITORY-VERIFIED` |
| `npm run build`                         | Repository-verified; production build completed and generated 14 routes. | `REPOSITORY-VERIFIED` |
| `npm run test:e2e:ci` (clean host run)  | Host-verified; 10 credential-free tests passed.                          | `HOST-VERIFIED`       |
| `git diff --check`                      | Repository-verified; no diff errors.                                     | `REPOSITORY-VERIFIED` |
| `npm run supabase:start`                | Host-verified; reduced local stack started successfully.                 | `HOST-VERIFIED`       |
| `npm run supabase:status`               | Host-verified; local stack status command completed successfully.        | `HOST-VERIFIED`       |
| `npm run db:reset`                      | Host-verified; migrations and seed applied on a clean local database.    | `HOST-VERIFIED`       |
| `npm run db:lint`                       | Host-verified; no schema errors found.                                   | `HOST-VERIFIED`       |
| `npm run db:types`                      | Host-verified; types regenerated from the local schema.                  | `HOST-VERIFIED`       |
| `npm run test:authorization:rls`        | Host-verified; authorization/RLS integration passed.                     | `HOST-VERIFIED`       |
| `npm run test:providers:rls`            | Host-verified; Provider RLS integration passed.                          | `HOST-VERIFIED`       |
| `npm run test:provider-memberships:rls` | Host-verified; membership RLS integration passed.                        | `HOST-VERIFIED`       |
| `npm run test:provider-imports:rls`     | Host-verified; import RLS integration passed.                            | `HOST-VERIFIED`       |
| `npm run test:provider-claims:rls`      | Host-verified; claim RLS integration passed.                             | `HOST-VERIFIED`       |
| `npm run test:admin-operations:rls`     | Host-verified; admin operations RLS integration passed.                  | `HOST-VERIFIED`       |
| `npm run test:e2e:ci` (refresh)         | Host-verified; 10 credential-free tests passed.                          | `HOST-VERIFIED`       |
| post-E2E `npm run build`                | Repository-verified; production build completed after E2E.               | `REPOSITORY-VERIFIED` |

The default Playwright suite is credential-free. Authenticated Supabase
workflows remain separate and require the local host runtime and test accounts;
they are not a deployment prerequisite. If a future host run is unavailable,
replace only the affected rows with `UNVERIFIED` and record the exact reason.

## Rollback and stop conditions

Do not roll back by editing migrations or deleting production data. Stop the
release for a failed security/privacy gate, a migration mismatch, a broken
authentication or authorization boundary, an unavailable required credential,
or any need to mutate a hosted project. Restore the last approved application
artifact through the deployment platform's normal rollback mechanism, then
investigate with local fixtures and a new reviewed task.

## Known limitations and handoff

This alpha does not include programs, sessions, locations, inventory, CRM,
enrollment, payments, billing, reviews, notifications, analytics, or a general
admin console. Those domains require separately approved roadmap tasks. TASK-015
is the hard stop: no TASK-016 work is planned or started by this repository
workflow.
