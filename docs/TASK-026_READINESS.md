# TASK-026 Public Alpha Readiness

TASK-026 hardens the existing Provider-level Public Alpha without introducing
another business domain. OAuth availability is deployment configuration, not a
client-side guess: `GOOGLE_OAUTH_ENABLED` defaults to `false` and must be set to
`true` only when the target Supabase project has Google OAuth configured. The
sign-in page does not render a Google control while that flag is disabled.

## Evidence

- `REPOSITORY-VERIFIED`: strict TypeScript, lint, formatting, unit/component
  tests, production build, and credential-free Playwright coverage.
- `HOST-VERIFIED`: local Windows reduced-Supabase reset, database lint, Auth
  E2E, Admin E2E, and Provider operations/RLS checks where the host command
  completed successfully.
- `UNVERIFIED`: any hosted OAuth provider configuration and hosted deployment
  smoke validation. No hosted project was mutated.

## Boundaries

The readiness pass preserves server-derived Auth and admin authorization,
active-only public Provider reads, private import/claim/audit data, safe
redirect handling, and the Provider-only architecture. TASK-027 and later
domains remain out of scope.
