# Authentication Foundation

TASK-004 adds a narrow email/password authentication boundary. Supabase Auth owns credential storage and sessions; Elumi360 does not create profiles, roles, business tables, or application password storage.

## Architecture

The browser and Server Component factories from TASK-003 remain the only normal Supabase client factories. Server Actions in `src/modules/auth/actions.ts` validate form data with Zod and call `signUp`, `signInWithPassword`, or `signOut({ scope: "local" })`. Sessions are stored in SSR cookies.

The root `proxy.ts` delegates to `src/lib/supabase/proxy.ts`. The helper creates a new request-scoped `createServerClient<Database>`, uses only `getAll`/`setAll`, calls `auth.getClaims()`, refreshes cookies, and preserves those cookies on redirects. `/account` independently calls `getClaims()` in a server-only helper; Proxy is not the authorization boundary by itself.

Public routes are `/`, `/api/health`, `/auth/confirm`, `/auth/error`, and `/sign-up/check-email`. `/sign-in` and `/sign-up` are guest-preferred. `/account` and its descendants are protected. Return paths accept only internal paths such as `/account?tab=security`; scheme-based, scheme-relative, backslash, control-character, and oversized values fall back safely.

## Local development

The local Supabase configuration enables email/password sign-up and disables email confirmations. The reduced TASK-003 service profile remains in use and does not enable Mailpit. The Windows development environment uses Podman through WSL; see [`SUPABASE.md`](./SUPABASE.md) for the 8 GB machine rationale and networking troubleshooting.

Start the local stack and inspect its public URL/key, then place only those public values in the ignored `.env.local`:

```text
npm run supabase:start
npm run supabase:status
npm run db:reset
npm run dev:e2e
```

In another terminal, run the separate local authentication workflow:

```text
npm run test:e2e:auth
npm run db:reset
npm run supabase:stop
```

The test creates a unique local account through the public sign-up form. It uses no admin client and no service-role key. The default `npm run test:e2e` suite remains credential-free and does not require Supabase.

## Confirmation, recovery, and OAuth

Local confirmations stay disabled so authentication E2E is deterministic without Mailpit. Hosted environments may enable confirmation later with appropriate Site URL, redirect URL, email template, and SMTP decisions. `/auth/confirm` accepts only the supported signup/email token-hash types (`email` and `signup`), removes tokens from the final URL, and maps failures to a stable error code.

TASK-019 adds an internal `/auth/callback` OAuth/recovery exchange boundary,
`/auth/recovery` request page, and `/auth/recovery/update` completion page.
Google OAuth is initiated server-side and may degrade safely when the provider
is not configured. Recovery completion requires verified claims from the
exchanged recovery session before `auth.updateUser({ password })` is called.
Callback `next` values are restricted to same-origin internal paths; raw
OAuth/Auth errors and tokens are never rendered. Magic links, OTP login, phone
auth, MFA, passkeys, roles, and business authorization remain deferred to their
owning tasks. Private account Profiles are implemented separately in
[`PROFILES.md`](./PROFILES.md). Never add service-role/admin configuration or
mutate a hosted project from this task.
