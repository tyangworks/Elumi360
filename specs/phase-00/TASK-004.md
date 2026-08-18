# Elumi360 — TASK-004 Authentication Foundation

**Task ID:** TASK-004  
**Phase:** Phase 00 — Engineering Foundation  
**Status:** READY FOR DEVELOPMENT  
**Depends on:** TASK-003 — Supabase Foundation (APPROVED + COMMITTED + TAGGED `task-003-complete`)  
**Next task:** TASK-005 — Profiles  
**Repository root:** `C:\Elumi360`  
**Canonical specification path:** `C:\Elumi360\specs\phase-00\TASK-004.md`

---

# 1. Objective

Establish the first production-shaped authentication foundation for Elumi360 using the Supabase SSR infrastructure completed in TASK-003.

TASK-004 must make the application capable of reliably answering:

> Is this request associated with a valid authenticated Supabase user?

It must provide:

- email + password sign-up;
- email + password sign-in;
- current-session sign-out;
- SSR-safe session refresh using the Next.js 16 `proxy.ts` convention;
- verified identity checks using Supabase Auth `getClaims()`;
- a minimal protected authenticated route;
- safe redirects into and out of authentication flows;
- a confirmation-capable route for hosted email-confirmation flows;
- minimal accessible authentication UI;
- server-side authentication actions;
- deterministic validation and error handling;
- unit tests that do not require a running Supabase stack;
- a separate local Supabase-backed authentication E2E workflow;
- documentation and AI-agent guardrails.

TASK-004 must deliberately stop before:

- application profiles;
- parent/provider identity modeling;
- organizations or provider staff membership;
- roles or RBAC;
- business authorization policies;
- business tables;
- business-data RLS;
- social login / OAuth;
- magic links;
- passwordless OTP login;
- phone/SMS authentication;
- MFA;
- passkeys;
- anonymous sign-in;
- password recovery/reset UX;
- production SMTP configuration;
- CAPTCHA/bot protection;
- rate-limit infrastructure outside Supabase Auth;
- admin/service-role clients;
- hosted Supabase project linking or mutation.

TASK-005 owns Profiles. Authentication must not preempt it.

---

# 2. Current Architectural Baseline

At the start of TASK-004, Elumi360 has an approved foundation consisting of:

- Next.js `16.3.1` App Router;
- React;
- strict TypeScript;
- Tailwind CSS;
- shadcn/ui;
- Vitest + React Testing Library;
- Playwright;
- GitHub Actions Linux CI;
- TASK-002 typed runtime configuration;
- TASK-003 typed Supabase public configuration;
- `@supabase/supabase-js`;
- `@supabase/ssr`;
- project-pinned Supabase CLI;
- request-scoped Supabase server client factory;
- Supabase browser client factory;
- generated `Database` types;
- local Supabase project under `supabase/`;
- Podman/WSL local container workflow on the authoritative Windows development host;
- reduced local Supabase service profile;
- modular-monolith repository structure.

TASK-004 must preserve all approved TASK-001, TASK-002, and TASK-003 behavior unless this specification explicitly extends it.

---

# 3. Official Reference Baseline

Implementation decisions in this specification are aligned with the official documentation available on **2026-08-17**.

Developer and Reviewer should use current official documentation as the primary source of truth if an installed package signature differs from an example in this document.

Reference topics:

- Supabase — Creating a Supabase client for SSR;
- Supabase — Password-based Auth;
- Supabase JavaScript — `signUp`;
- Supabase JavaScript — `signInWithPassword`;
- Supabase JavaScript — `signOut`;
- Supabase JavaScript — `getClaims`;
- Supabase JavaScript — `verifyOtp`;
- Supabase — Redirect URLs;
- Supabase CLI configuration;
- Next.js 16 — Proxy;
- Next.js — Authentication guide;
- Next.js — async `cookies()`.

Important current architectural facts:

1. Next.js 16 renamed the `middleware.ts` convention to `proxy.ts`.
2. Supabase SSR uses cookie-backed browser/server clients from `@supabase/ssr`.
3. Supabase recommends `getClaims()` for trusted identity verification and protected data/page decisions.
4. `getSession()` reads session values from storage and must not be treated as proof of identity in server authorization paths.
5. Server Components cannot reliably write refreshed auth cookies; Proxy is responsible for refreshing and propagating session cookies.
6. Current Supabase SSR cookie adapters use `getAll` / `setAll`, not legacy `get` / `set` / `remove` methods.
7. Email confirmation is normally enabled by default on hosted Supabase projects but disabled by default in local development/self-hosted configuration.

---

# 4. Authentication Scope Summary

TASK-004 authentication is intentionally narrow:

```text
Identifier:     email
Credential:     password
Session:        Supabase Auth cookie-backed SSR session
Trust check:    auth.getClaims()
Mutation path:  Server Actions
Refresh path:   Next.js 16 Proxy
Protected UI:   /account
Profile data:   none
Role data:      none
Business data:  none
Admin key:      none
```

The implementation should be complete enough to establish a reliable authenticated identity boundary, but small enough that TASK-005 can introduce profiles without undoing TASK-004 architecture.

---

# 5. Explicit Out-of-Scope Features

Do **not** implement the following in TASK-004:

```text
Google login
Apple login
Facebook login
GitHub login
Microsoft login
OAuth provider configuration
magic-link login
email OTP login
SMS/phone login
anonymous login
MFA
TOTP
WebAuthn / passkeys
password reset UI
forgot-password email flow
account deletion
email change
password change while signed in
invite flow
admin user creation
admin user deletion
service-role client
profile table
provider profile
parent profile
family record
organization membership
staff membership
roles
permissions
RBAC
ABAC
business RLS
billing entitlement
onboarding wizard
```

Do not add placeholders that accidentally become architecture commitments for these features.

---

# 6. Architectural Decision Register

TASK-004 makes the following binding decisions.

## D-001 — Supabase Auth is the authentication system

Do not introduce another auth provider or authentication abstraction library.

## D-002 — Email/password only

Sign-up and sign-in accept email + password only.

## D-003 — SSR cookie sessions

Authentication uses existing `@supabase/ssr` browser/server clients and cookie storage.

## D-004 — Next.js 16 `proxy.ts`

Use `proxy.ts`, not legacy `middleware.ts`, for auth refresh infrastructure.

## D-005 — `getClaims()` establishes trusted identity

Protected server paths and Proxy decisions must not trust `getSession()`.

## D-006 — Server Actions perform auth mutations

Sign-up, sign-in, and sign-out are implemented through Server Actions.

## D-007 — Proxy is not the sole authorization boundary

Proxy may redirect for UX and must refresh sessions, but protected server routes must independently verify identity.

## D-008 — No application user/profile table

Supabase-managed `auth.users` exists internally. TASK-004 must not create a duplicate public `users` or `profiles` table.

## D-009 — Local confirmation remains disabled

Local development keeps Supabase Auth email confirmations disabled so the reduced local stack does not need Mailpit.

## D-010 — Hosted confirmation behavior is supported by code

Sign-up code must correctly handle both:

- immediate session returned; and
- user created but no session returned because confirmation is required.

A confirmation endpoint is included for future hosted use.

## D-011 — Password recovery is deferred

Password reset requires an email-delivery flow and belongs to a later auth-hardening task.

## D-012 — Auth E2E stays separate from default CI E2E

Default CI remains credential-free and does not start Supabase.

## D-013 — No elevated key

All auth behavior runs through the publishable key as the current user.

---

# 7. Authentication Identity Model

TASK-004 must distinguish these concepts:

```text
Supabase Auth user
    ≠
Elumi360 application profile
```

A Supabase Auth user establishes cryptographic/account identity.

TASK-005 will attach application-level profile information to that identity.

TASK-004 may use only authentication-native information such as:

- verified JWT subject (`sub`);
- email claim if present;
- authentication/session timestamps if needed for diagnostics;
- Supabase Auth user/session identifiers where required by the SDK.

TASK-004 must not store application concepts inside auth metadata such as:

```text
role = "provider"
role = "parent"
company_name
family_name
provider_id
organization_id
subscription_plan
permissions
```

Do not turn `user_metadata` or `app_metadata` into a premature profile database.

---

# 8. Trust Model

The trusted identity boundary is:

```text
request cookies
      │
      ▼
Supabase SSR client
      │
      ▼
auth.getClaims()
      │
      ▼
verified JWT claims
      │
      ▼
server decision
```

A protected server route may trust verified claims returned by `getClaims()` according to current Supabase semantics.

Do not trust:

- a raw cookie value;
- a request query parameter containing a user ID;
- browser local state;
- `getSession().data.session.user` as an authorization primitive;
- client-provided metadata;
- a hidden form field claiming a user identity.

---

# 9. `getSession()` Policy

`supabase.auth.getSession()` is not forbidden everywhere in the entire future application, because future code may legitimately need the raw access token.

However, in TASK-004 it must **not** be used to decide:

- whether a route is protected;
- whether a user is authenticated;
- whether the current request belongs to a specific identity;
- whether a user may view authenticated content.

For authentication trust decisions use:

```ts
supabase.auth.getClaims();
```

If a Developer introduces `getSession()` in TASK-004, the completion report must explain the exact non-trust use case. Otherwise remove it.

---

# 10. Session Refresh Architecture

TASK-003 deliberately deferred session refresh.

TASK-004 must add it.

Target architecture:

```text
Browser request
      │
      ▼
proxy.ts
      │
      ▼
src/lib/supabase/proxy.ts
      │
      ├── reads request cookies
      ├── creates request-scoped createServerClient<Database>
      ├── calls auth.getClaims()
      ├── writes refreshed cookies onto request
      ├── writes refreshed cookies onto response
      └── optionally performs route redirect
      │
      ▼
Server Component / Server Action / Route Handler
```

Proxy must preserve Supabase cookie mutations.

Dropping refreshed cookies from a redirected response is a correctness bug.

---

# 11. Next.js 16 Proxy Convention

Create at repository root:

```text
proxy.ts
```

Do not create:

```text
middleware.ts
```

Do not export a function named:

```text
middleware
```

Use the Next.js 16 convention:

```ts
export async function proxy(request: NextRequest) {
  // ...
}
```

The root file should remain thin and delegate Supabase-specific behavior to a dedicated helper.

Preferred shape:

```ts
import type { NextRequest } from "next/server";
import { updateSupabaseAuthSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  return updateSupabaseAuthSession(request);
}
```

Exact names may differ if clearly descriptive.

---

# 12. Proxy Matcher Strategy

TASK-004 must not accidentally make the existing public homepage and `/api/health` dependent on local Supabase credentials.

Therefore the initial matcher must be scoped to authentication-relevant routes introduced by TASK-004.

It should cover at minimum:

```text
/account
/account/*
/sign-in
/sign-up
/sign-up/*
/auth/*
```

Do not match static assets.

Do not force the public homepage through Supabase merely to demonstrate auth infrastructure.

This deliberately preserves the approved behavior that:

```text
npm run build
```

and the existing basic E2E workflow can run without `.env.local` or a live Supabase stack.

Future tasks that add protected application surfaces must extend the Proxy matcher deliberately.

---

# 13. Route Classification

TASK-004 defines three route classes.

## Public

```text
/
/api/health
/auth/confirm
/auth/error
/sign-up/check-email
```

## Guest-preferred / guest-only UX

```text
/sign-in
/sign-up
```

If a request to one of these routes already has verified authenticated claims, Proxy may redirect to `/account`.

This is UX behavior, not authorization.

## Protected

```text
/account
/account/*
```

Unauthenticated access redirects to `/sign-in` with a sanitized `next` target.

---

# 14. Defense in Depth for Protected Routes

Proxy is not the sole access-control boundary.

The `/account` Server Component must independently verify identity using a server-only helper that calls `auth.getClaims()`.

Conceptual flow:

```ts
const claims = await requireVerifiedAuthClaims();
```

If valid claims are unavailable:

```text
redirect('/sign-in?next=%2Faccount')
```

This requirement follows the broader Next.js security principle that Proxy alone must not be treated as the only authorization layer.

Future data-access code must repeat authorization at the data-access boundary as appropriate.

---

# 15. Existing Supabase Client Factories Must Be Preserved

TASK-003 created:

```text
src/lib/supabase/client.ts
src/lib/supabase/server.ts
```

TASK-004 must reuse them.

Do not replace them with deprecated helpers.

Do not create a second competing browser/server client architecture.

They must continue to use:

```text
@supabase/ssr
createBrowserClient<Database>
createServerClient<Database>
getAll/setAll
async cookies()
publishable key
```

No service-role key.

---

# 16. Dedicated Proxy Supabase Client

Proxy cannot directly reuse the normal server client factory because Proxy operates on `NextRequest` / `NextResponse` cookies rather than `next/headers` `cookies()`.

Create a dedicated helper such as:

```text
src/lib/supabase/proxy.ts
```

It should create its own request-scoped `createServerClient<Database>`.

Do not create a module-global singleton.

---

# 17. Current Proxy Cookie Adapter

Use only current cookie adapter methods:

```text
getAll
setAll
```

Do not implement legacy adapter methods:

```text
get
set
remove
```

The adapter must conceptually:

1. return `request.cookies.getAll()`;
2. when Supabase writes cookies, update request cookies;
3. recreate/update the response as required by the installed `@supabase/ssr` API;
4. apply each cookie to response cookies;
5. preserve any headers supplied by the current `setAll` signature.

Follow the installed package types exactly.

---

# 18. Immediate Identity Verification in Proxy

After constructing the Proxy Supabase client, call `auth.getClaims()` immediately.

Do not insert unrelated application logic between client construction and identity verification.

Avoid patterns such as:

```text
create client
→ fetch some application API
→ inspect query params
→ log request
→ then getClaims
```

Preferred:

```text
create client
→ getClaims
→ route policy
→ response
```

This keeps session refresh behavior predictable.

---

# 19. Proxy Response Invariant

If no redirect is required, return the response object carrying Supabase cookie updates.

Do not discard it and create a fresh `NextResponse.next()` without copying cookies.

If a redirect is required:

- create the redirect response;
- copy all refreshed auth cookies from the Supabase response;
- preserve relevant cookie options;
- do not expose tokens in URL parameters;
- do not copy unsafe unrelated headers blindly.

Unit tests must verify refreshed cookie preservation across redirects.

---

# 20. Auth Domain Module

Create a focused module boundary such as:

```text
src/modules/auth/
```

Recommended responsibilities:

```text
validation.ts   — form schemas
errors.ts       — normalized action errors/messages
redirects.ts    — safe next-path handling
server.ts       — server-only verified-identity helpers
actions.ts      — auth Server Actions
components/     — auth form components
__tests__/      — module tests
```

Exact filenames may vary, but responsibilities must remain clear.

Do not place all auth logic inside route pages.

---

# 21. Suggested Repository Shape

A reasonable target is:

```text
C:\Elumi360
├── proxy.ts
├── src/
│   ├── app/
│   │   ├── (auth)/
│   │   │   ├── sign-in/
│   │   │   │   └── page.tsx
│   │   │   ├── sign-up/
│   │   │   │   ├── page.tsx
│   │   │   │   └── check-email/
│   │   │   │       └── page.tsx
│   │   │   └── auth-error/   (optional route-group placement)
│   │   ├── auth/
│   │   │   ├── confirm/
│   │   │   │   └── route.ts
│   │   │   └── error/
│   │   │       └── page.tsx
│   │   └── account/
│   │       └── page.tsx
│   ├── lib/
│   │   └── supabase/
│   │       └── proxy.ts
│   └── modules/
│       └── auth/
│           ├── actions.ts
│           ├── errors.ts
│           ├── redirects.ts
│           ├── server.ts
│           ├── validation.ts
│           ├── components/
│           └── __tests__/
├── e2e-auth/
│   └── auth.spec.ts
└── playwright.auth.config.ts
```

Do not treat this exact tree as more important than clean module boundaries.

Do **not** create a broad barrel that accidentally re-exports server-only auth code to client modules.

---

# 22. Server Action Strategy

Sign-up, sign-in, and sign-out should use Server Actions.

The action module must begin with:

```ts
"use server";
```

Do not use browser JavaScript to directly call `signInWithPassword()` unless there is a demonstrated requirement not covered by Server Actions.

Benefits for this task:

- centralized input validation;
- centralized error normalization;
- cookie writes happen in a supported server mutation context;
- no unnecessary global auth state store;
- easy unit mocking;
- no exposure of raw Supabase errors to UI.

---

# 23. Auth Action State Contract

Interactive forms should use a typed action result instead of throwing raw SDK errors into the component tree.

Recommended conceptual contract:

```ts
type AuthActionState = {
  status: "idle" | "error" | "success";
  message?: string;
  fieldErrors?: {
    email?: string[];
    password?: string[];
    confirmPassword?: string[];
  };
};
```

Exact shape may differ.

Requirements:

- serializable;
- no Supabase access token;
- no refresh token;
- no password;
- no raw stack trace;
- no full SDK error object;
- stable enough for UI tests.

---

# 24. Validation Technology

Use the existing Zod dependency from TASK-002.

Do not install another validation library.

Validation belongs server-side even if client/browser constraints are also present.

HTML attributes are UX hints, not trusted validation.

---

# 25. Sign-Up Input Schema

Sign-up fields:

```text
email
password
confirmPassword
```

No name, role, provider type, phone number, organization, or profile metadata.

Recommended rules:

### Email

- string;
- trim surrounding whitespace;
- valid email format;
- maximum reasonable length, e.g. 320 characters.

### Password

- string;
- do not trim;
- minimum 8 characters;
- allow passphrases and spaces;
- do not require arbitrary uppercase/lowercase/symbol composition;
- use a generous upper bound only to avoid pathological payloads, not to discourage passphrases.

### Confirm password

- must exactly equal password.

The application policy must not be weaker than the intended hosted Supabase password policy before production launch.

TASK-004 does not mutate hosted Auth settings.

---

# 26. Password Handling Rules

Never:

- trim a password;
- lowercase a password;
- log a password;
- include a password in a query string;
- place a password in cookies;
- include a password in action-state error messages;
- store a password in application tables;
- hash a password in application code.

Supabase Auth owns password storage and verification.

---

# 27. Email Handling Rules

Normalize only what is safe and useful.

At minimum:

```text
trim surrounding whitespace
```

Do not build custom provider-specific email canonicalization such as:

```text
remove Gmail dots
remove + aliases
force domain-specific rewrites
```

Do not expose account existence through different public messages.

---

# 28. Sign-Up Action

Create a Server Action such as:

```text
signUpWithEmailPassword
```

Flow:

```text
FormData
  ↓
Zod validation
  ↓
createSupabaseServerClient()
  ↓
supabase.auth.signUp({ email, password })
  ↓
branch on error/session
```

Requirements:

1. Validate before Supabase call.
2. Do not send `confirmPassword` to Supabase.
3. Do not store profile metadata.
4. Do not use an admin client.
5. Do not reveal whether an existing account was found.
6. If a session is returned, redirect to safe authenticated destination (default `/account`).
7. If user creation succeeds but no session exists, redirect to `/sign-up/check-email`.
8. If Supabase rejects the request, return a normalized user-safe message.

---

# 29. Sign-Up Confirmation Branch

The action must support both Supabase modes.

## Local development

TASK-004 local config keeps email confirmation disabled.

Expected result:

```text
signUp → session returned → redirect /account
```

## Hosted future environment

Email confirmation may be enabled.

Expected result:

```text
signUp → user returned, session null → /sign-up/check-email
```

Do not assume one mode in code.

---

# 30. Sign-In Input Schema

Sign-in fields:

```text
email
password
```

Use the same email normalization rules.

Password:

- non-empty;
- no trimming;
- do not reapply sign-up-only confirmation matching;
- do not transform.

A malformed email should fail validation before a Supabase call.

---

# 31. Sign-In Action

Create a Server Action such as:

```text
signInWithEmailPassword
```

Use:

```ts
supabase.auth.signInWithPassword({
  email,
  password,
});
```

On success:

- redirect to sanitized `next` path if present;
- otherwise redirect to `/account`.

On failure:

- return a generic authentication message;
- do not reveal whether the email exists;
- do not display raw Supabase response internals.

Suggested user-facing message:

```text
Email or password is incorrect.
```

Keep copy concise.

---

# 32. Sign-Out Action

Create a Server Action such as:

```text
signOutCurrentSession
```

Use explicit current-session scope:

```ts
supabase.auth.signOut({ scope: "local" });
```

Do not rely on the SDK default global sign-out scope.

Reason:

TASK-004 should sign out the current browser/session without unexpectedly revoking every device session for the account.

After success:

```text
redirect /sign-in
```

If sign-out encounters an SDK error, the action should still avoid exposing token details or raw SDK internals.

---

# 33. No Client-Side Global Session Store

Do not add:

```text
Redux
Zustand
MobX
custom AuthContext
persistent user store
```

just for TASK-004.

Server Components and Supabase SSR cookies are the primary identity/session mechanism.

Do not add a global `onAuthStateChange` listener unless a concrete TASK-004 requirement demands it.

---

# 34. Safe Redirect Requirement

Authentication flows commonly carry a `next` target.

This is an open-redirect risk.

Create a small tested helper such as:

```text
getSafeInternalRedirectPath(value, fallback)
```

A valid redirect target must:

- be a string;
- start with exactly one `/`;
- not start with `//`;
- not contain a URL scheme;
- not begin with a backslash;
- remain within Elumi360 origin;
- stay within a reasonable length;
- preserve legitimate query strings/fragments when safe.

Examples:

Accepted:

```text
/account
/account?tab=security
/account/settings#password
```

Rejected:

```text
https://evil.example
//evil.example
\\evil.example
javascript:alert(1)
```

Rejected values use fallback:

```text
/account
```

---

# 35. Protected-Route Redirect Behavior

Signed-out request:

```text
GET /account
```

should redirect to:

```text
/sign-in?next=%2Faccount
```

For a nested protected path, preserve path and query safely.

Example:

```text
/account?tab=x
```

may become:

```text
/sign-in?next=%2Faccount%3Ftab%3Dx
```

Do not include sensitive auth tokens in `next`.

---

# 36. Authenticated User on Guest Auth Pages

If verified authenticated claims exist and the user requests:

```text
/sign-in
/sign-up
```

Proxy may redirect to:

```text
/account
```

Do not redirect `/auth/error` or `/sign-up/check-email` solely because of this policy unless it is clearly harmless and tested.

---

# 37. Confirmation Route

Create:

```text
src/app/auth/confirm/route.ts
```

Purpose:

Support SSR-compatible email confirmation links when hosted email confirmation is enabled later.

It should accept the current Supabase token-hash pattern:

```text
/auth/confirm?token_hash=...&type=email
```

Use:

```ts
supabase.auth.verifyOtp({
  token_hash,
  type,
});
```

according to current SDK types.

TASK-004 only needs signup/email-confirmation types.

Do not expand this into password recovery, invite, or magic-link UX.

---

# 38. Confirmation Route Input Safety

The confirmation route must validate:

- `token_hash` is present and non-empty;
- `type` is one of the types TASK-004 intentionally supports;
- optional `next` target is sanitized.

Do not blindly cast arbitrary user input into `EmailOtpType` and pass it through without an allow-list.

Do not log:

```text
token_hash
session token
refresh token
```

---

# 39. Confirmation Route Success

On successful OTP/token-hash verification:

- session cookies must be written through the server client;
- redirect to safe `next` if present;
- otherwise redirect to `/account`;
- ensure the final browser URL does not retain `token_hash`.

The raw confirmation token must disappear from the visible URL after processing.

---

# 40. Confirmation Route Failure

On invalid, missing, expired, or already-used confirmation input:

redirect to:

```text
/auth/error?code=confirmation_failed
```

or an equivalent stable non-sensitive code.

Do not redirect with:

```text
?error=<raw Supabase message>
?token_hash=...
```

Do not leak Auth server internals.

---

# 41. Auth Error Page

Create a minimal public error page at:

```text
/auth/error
```

It should support safe, enumerated error codes.

Example:

```text
confirmation_failed
invalid_request
```

The page must not render arbitrary query-string HTML or raw error objects.

Provide a clear path back to:

```text
/sign-in
```

and/or:

```text
/sign-up
```

---

# 42. Sign-Up Page

Create:

```text
/sign-up
```

Minimum fields:

- email;
- password;
- confirm password;
- submit button;
- link to sign in.

Do not ask for:

- first name;
- last name;
- child information;
- organization;
- provider role;
- language preference;
- phone;
- address.

Those are not authentication.

---

# 43. Sign-In Page

Create:

```text
/sign-in
```

Minimum fields:

- email;
- password;
- submit button;
- link to sign up.

Do not add a non-functional “Forgot password?” link unless a later task owns the destination.

Do not add disabled social-login buttons.

---

# 44. Check-Email Page

Create:

```text
/sign-up/check-email
```

Purpose:

Support hosted environments where confirmation is required.

Message should be generic, for example:

```text
Check your email to continue setting up your account.
```

Do not include the submitted email in the URL.

Do not reveal whether the address already existed.

---

# 45. Account Page

Create a deliberately minimal protected route:

```text
/account
```

Purpose:

Prove the authenticated boundary, not implement a user profile.

It may display:

- “You are signed in”;
- email claim if safely available;
- sign-out control.

It must not create or query:

```text
profiles
providers
parents
families
organizations
```

No business navigation is required.

---

# 46. Account Page Identity Verification

The Account Server Component must call the server-only verified identity helper.

Do not trust a prop passed from Proxy.

Do not trust client state.

Do not use `getSession()` as the account gate.

If verification fails, redirect safely to sign in.

---

# 47. UI Design Boundary

UI should be clean and production-shaped but intentionally minimal.

Use existing Tailwind/shadcn primitives where appropriate.

Do not launch a design-system rewrite.

Do not redesign the entire homepage.

No marketing content expansion is required.

---

# 48. Accessibility Requirements

Authentication forms must have:

- visible labels;
- correctly associated label/input IDs;
- keyboard-accessible controls;
- meaningful button text;
- `type="email"` for email;
- password input types;
- `autocomplete="email"`;
- `autocomplete="current-password"` on sign-in;
- `autocomplete="new-password"` on sign-up;
- error text that can be announced/read;
- disabled/pending submit behavior without trapping focus.

Do not use placeholder text as the only label.

---

# 49. Pending Submission UX

Prevent accidental duplicate submissions while an auth Server Action is pending.

Use a small React form-status pattern if needed.

Requirements:

- submit button becomes pending/disabled;
- text remains understandable;
- no spinner dependency is required;
- action remains functional without custom client state management.

---

# 50. Error Message Policy

User-facing messages should be stable and intentionally generic.

Examples:

### Validation

```text
Enter a valid email address.
Password must be at least 8 characters.
Passwords do not match.
```

### Sign in

```text
Email or password is incorrect.
```

### Sign up

Use a generic account-creation failure rather than exposing internal account existence.

### Service issue

```text
Authentication is temporarily unavailable. Try again.
```

Never display raw stack traces.

---

# 51. User Enumeration Resistance

Authentication UI must not reliably reveal whether an email is registered.

Do not implement response distinctions such as:

```text
No account exists for this email.
This email is already registered.
```

if the provider intentionally obscures that state.

Do not defeat Supabase's account-enumeration protections by adding custom lookups.

No query of `auth.users` should be added.

---

# 52. Logging Rules

Do not log:

- password;
- confirm password;
- access token;
- refresh token;
- cookie values;
- token hash;
- complete `FormData`;
- raw auth headers;
- full Supabase session.

If development logging is needed, log only non-sensitive event context, e.g.:

```text
auth.sign_in.failed
```

without user secrets.

TASK-004 does not require a new logging framework.

---

# 53. Security Key Boundary

Continue using only:

```text
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
```

Do not introduce:

```text
SUPABASE_SECRET_KEY
SUPABASE_SERVICE_ROLE_KEY
sb_secret_...
service_role
```

into application runtime configuration.

Do not create:

```text
createSupabaseAdminClient()
```

TASK-004 does not need administrative Auth APIs.

---

# 54. Local Supabase Auth Configuration

Review:

```text
supabase/config.toml
```

TASK-004 local requirements:

- email sign-up enabled;
- email/password Auth enabled;
- email confirmations disabled locally;
- no OAuth providers;
- no SMS providers;
- no production SMTP credentials;
- no CAPTCHA provider secrets;
- no external auth hooks.

If current CLI-generated config already satisfies these requirements, do not churn unrelated settings.

---

# 55. Local Email Confirmation Policy

For the authoritative local environment:

```toml
[auth.email]
enable_confirmations = false
```

or the exact equivalent supported by the installed Supabase CLI configuration.

Reason:

- local auth E2E should remain deterministic;
- TASK-003 reduced stack intentionally excludes Mailpit;
- TASK-004 is validating authentication/session mechanics, not email-delivery infrastructure.

Do not enable Mailpit just to test signup confirmation in this task.

---

# 56. Hosted Email Confirmation Readiness

Hosted Supabase commonly requires email confirmation by default.

TASK-004 must not mutate a hosted project, but code must be compatible with confirmation-required sign-up.

Documentation must state that before production launch a hosted environment will need:

- correct Site URL;
- allowed redirect URL configuration;
- email confirmation policy decision;
- confirmation email template compatible with SSR token-hash flow if that route is used;
- production SMTP decision.

These are deployment prerequisites, not TASK-004 hosted mutations.

---

# 57. No Mailpit in Default Local Stack

Keep the TASK-003 reduced local startup profile unless a concrete TASK-004 requirement makes a change unavoidable.

Current reduced profile excludes:

```text
realtime
storage-api
imgproxy
mailpit
edge-runtime
logflare
vector
supavisor
```

TASK-004 authentication does not require these services when local email confirmation is disabled.

Do not expand the stack merely because Supabase has optional services.

---

# 58. Password Reset Boundary

Do not implement:

```text
resetPasswordForEmail
PASSWORD_RECOVERY UI
update-password page
recovery callback
```

in TASK-004.

Reason:

A correct recovery flow requires email delivery, redirect configuration, recovery-state handling, and additional security review.

Document it as a future authentication-hardening feature.

---

# 59. OAuth Boundary

Do not add:

```text
signInWithOAuth
Google
Apple
Facebook
GitHub
Microsoft
```

Do not add provider buttons.

Do not add OAuth callback branches.

Do not place provider secrets in config.

---

# 60. MFA / Passkey Boundary

Do not add:

- TOTP;
- SMS MFA;
- passkeys;
- WebAuthn;
- factor enrollment;
- recovery codes.

These require separate UX and account-recovery design.

---

# 61. Profiles Boundary

TASK-005 owns Profiles.

TASK-004 must not create a migration for:

```text
profiles
user_profiles
users
parents
providers
```

Do not create triggers that mirror `auth.users` into an application table.

Do not create role columns.

Do not create profile RLS.

---

# 62. Database Migration Policy

TASK-004 should require **no application schema migration**.

Supabase Auth manages its internal `auth` schema.

Do not create SQL merely to make TASK-004 appear to have a migration.

If Developer believes a migration is required, stop and explain why before adding one.

Any legitimate migration would require Reviewer scrutiny for scope creep into TASK-005.

---

# 63. Seed Policy

Keep:

```text
supabase/seed.sql
```

free of fake auth users.

Do not insert into:

```text
auth.users
```

Do not store test passwords in seed SQL.

Local auth E2E users should be created through the public sign-up flow.

---

# 64. Generated Database Types

Because TASK-004 does not add an application schema migration, `Database` types should normally remain semantically unchanged.

Do not manually edit:

```text
src/types/database.types.ts
```

If any database configuration operation causes schema/type output to change unexpectedly, inspect the diff and explain it.

Do not commit unrelated generated churn.

---

# 65. Runtime Environment Configuration

TASK-004 must continue using the TASK-003 typed public Supabase config boundary.

Do not scatter:

```ts
process.env.NEXT_PUBLIC_SUPABASE_URL;
process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
```

through feature files.

Allowed low-level config modules remain the boundary.

Auth modules should consume the existing Supabase client factories.

---

# 66. Build Without `.env.local`

The repository must remain buildable without a local Supabase environment file.

Required:

```bash
npm run build
```

must PASS when `.env.local` is absent.

How:

- Supabase public validation remains lazy;
- auth SDK calls occur at request/action runtime, not module import;
- Proxy matcher is scoped so existing public routes do not require auth configuration;
- no static build step makes a network request to Supabase.

Do not add fake credentials solely to make build pass.

---

# 67. Public Homepage and Health Preservation

Keep:

```text
/
/api/health
```

functional without a live Supabase stack.

Do not change `/api/health` into a database/Auth readiness check.

Do not leak authentication configuration from health responses.

---

# 68. Default CI Strategy

Preserve the existing lightweight GitHub Actions Linux CI.

Default CI continues to run repository-level gates without starting the full local Supabase container stack.

Do not add a hosted Supabase project credential to CI.

Do not add a service-role key.

Do not make the basic homepage E2E depend on Supabase.

TASK-004 local auth integration is a separate developer validation workflow.

---

# 69. Separate Authentication E2E Workflow

Add an explicit local-only authentication integration workflow.

Recommended script:

```text
test:e2e:auth
```

Recommended separate test location:

```text
e2e-auth/
```

and separate Playwright config if needed:

```text
playwright.auth.config.ts
```

Do not place Supabase-dependent auth tests into the default E2E suite unless the default CI is intentionally rearchitected by a later task.

---

# 70. Authentication E2E Preconditions

Auth E2E requires:

1. local Podman/Supabase runtime available;
2. `npm run supabase:start` succeeds;
3. `.env.local` contains the local Supabase URL and local publishable key;
4. local email confirmations are disabled;
5. application dev/E2E server is running;
6. Windows host can reach local Supabase API port.

Do not automate writing `.env.local`.

Do not print the local Secret key.

---

# 71. Authentication E2E User Strategy

Create users through the public sign-up path.

Generate a unique test email per run, e.g. conceptually:

```text
elumi-auth-e2e+<unique>@example.com
```

Use a deterministic fake local test password stored only in the test source.

It is not a production secret.

Do not use real personal email addresses.

Do not use an admin API to create or delete the account.

---

# 72. Local Auth E2E Cleanup

Preferred cleanup is local database reset after the E2E validation sequence:

```bash
npm run db:reset
```

This removes local test Auth users along with local state.

Never run reset against a hosted project.

Do not build an admin cleanup client just for E2E.

---

# 73. Unit Test Isolation

`npm test` must remain fast and network-free.

Unit tests must not require:

- Podman;
- Docker;
- running Supabase;
- internet;
- hosted Auth project;
- `.env.local`.

Mock Supabase client boundaries.

Do not mock so deeply that tests merely reproduce implementation line by line.

---

# 74. Validation Unit Tests

Meaningful tests should include:

### Sign up

- valid email/password accepted;
- invalid email rejected;
- short password rejected;
- password not trimmed;
- matching confirmation accepted;
- mismatched confirmation rejected;
- no profile/role fields expected.

### Sign in

- valid shape accepted;
- malformed email rejected;
- empty password rejected;
- password whitespace is not silently normalized away.

---

# 75. Redirect Helper Unit Tests

Test at minimum:

Accepted:

```text
/account
/account?tab=x
/account/path#fragment
```

Rejected:

```text
https://evil.example
http://evil.example
//evil.example
\\evil.example
javascript:alert(1)
empty/null/undefined
unreasonably long input
```

Rejected targets return the intended fallback.

---

# 76. Sign-Up Action Unit Tests

Mock the server Supabase client.

Verify:

1. validation failure makes no Supabase call;
2. `signUp` receives email + password only;
3. confirm password is not passed;
4. profile metadata is not passed;
5. returned session leads to authenticated redirect;
6. success without session leads to check-email state/redirect;
7. provider error becomes normalized safe UI state;
8. raw error object is not returned.

---

# 77. Sign-In Action Unit Tests

Verify:

1. validation before SDK call;
2. correct `signInWithPassword` call;
3. success redirects to safe `next`;
4. malicious `next` falls back to `/account`;
5. invalid credentials map to generic message;
6. no account enumeration details leak.

---

# 78. Sign-Out Action Unit Tests

Verify:

```ts
signOut({ scope: "local" });
```

is used.

Verify successful sign-out redirects to sign in.

Do not test Supabase internals.

---

# 79. Verified Identity Helper Tests

Mock:

```text
auth.getClaims()
```

Verify:

- valid claims returned;
- missing/invalid claims produce unauthenticated behavior;
- helper does not use `getSession()`;
- helper is server-only;
- no service-role client is used.

---

# 80. Proxy Unit Tests

Tests must cover:

1. request cookie read via `getAll`;
2. response cookie writes via `setAll`;
3. `getClaims()` called;
4. no `getSession()` trust decision;
5. protected anonymous request redirects to sign-in;
6. redirect contains safe `next`;
7. authenticated protected request passes;
8. authenticated sign-in/sign-up request redirects to account;
9. public auth-support route remains accessible;
10. refreshed cookies survive redirects;
11. no legacy cookie adapter methods;
12. no singleton client state between requests.

---

# 81. Confirmation Route Unit Tests

Mock the server Supabase client and verify:

- valid supported type + token hash calls `verifyOtp`;
- success redirects without token hash in final URL;
- missing token redirects to safe auth error;
- unsupported type is rejected before SDK call;
- invalid verification maps to stable safe error code;
- malicious `next` is rejected;
- token hash is not logged or echoed.

---

# 82. UI Component Tests

Add focused RTL tests where useful.

Test behavior, not Tailwind classes.

Examples:

- visible labels;
- sign-in form submits expected fields;
- sign-up form includes confirm password;
- pending button state;
- field/global error rendering;
- link between sign-in/sign-up pages.

Avoid snapshot-heavy tests.

---

# 83. Local Authentication E2E Scenarios

The local Supabase-backed E2E must validate at minimum:

## Scenario 1 — Protected redirect

Signed-out browser requests `/account`.

Expected:

```text
redirect → /sign-in?next=...
```

## Scenario 2 — Sign up

Submit a unique valid email + password.

With local confirmations disabled:

```text
sign-up → authenticated session → /account
```

## Scenario 3 — Protected account visible

`/account` loads for signed-in user.

## Scenario 4 — Sign out

Sign out current session.

Expected:

```text
/sign-in
```

Then `/account` is protected again.

## Scenario 5 — Sign back in

Use the previously created local test account.

Expected:

```text
sign-in → /account
```

## Scenario 6 — Invalid credentials

Use an incorrect password.

Expected:

- generic error visible;
- no raw SDK error/token;
- no navigation to account.

---

# 84. No Confirmation E2E Requirement

TASK-004 does not require an end-to-end email delivery test because local confirmation is intentionally disabled and Mailpit is excluded from the reduced stack.

The confirmation route is validated through unit tests and code review.

A future email-delivery/auth-hardening task can enable Mailpit and validate actual confirmation/recovery emails.

---

# 85. Documentation

Update/create authentication documentation.

Recommended:

```text
docs/AUTHENTICATION.md
```

It must explain:

- TASK-004 scope;
- email/password model;
- SSR cookie model;
- Next.js 16 Proxy;
- why `getClaims()` is used;
- why `getSession()` is not trusted for server auth decisions;
- sign-up/sign-in/sign-out flow;
- protected route model;
- safe `next` redirects;
- local confirmation-disabled behavior;
- hosted confirmation-required behavior;
- confirmation endpoint;
- local auth E2E workflow;
- local test-user cleanup;
- no service-role key;
- no profiles/roles yet;
- deferred reset/OAuth/MFA features;
- troubleshooting notes;
- Windows Podman/WSL prerequisite inherited from TASK-003.

Do not put real keys into documentation.

---

# 86. README / AGENTS / Script Updates

## README

Add a concise Authentication Local Development section.

Do not duplicate the full auth document.

Include the canonical local sequence.

## AGENTS.md

Add rules such as:

1. Authentication trust decisions use `getClaims()` or a stronger current documented equivalent.
2. Do not use `getSession()` as server-side proof of identity.
3. Preserve Proxy auth-cookie response mutations.
4. Sanitize auth return URLs.
5. Do not expose raw Auth errors/tokens.
6. Do not create profiles/roles before TASK-005.
7. No admin/service-role client unless a future task explicitly authorizes it.
8. Do not add OAuth/MFA/password-reset flows without owning task.
9. Do not add Supabase-dependent tests to default CI without explicit CI design change.
10. Never manually edit generated database types.

## Package scripts

Keep TASK-003 scripts stable.

Add only narrowly useful scripts, preferably:

```text
test:e2e:auth
```

Do not make:

```text
npm test
npm run build
npm run test:e2e
```

automatically start Podman/Supabase.

---

# 87. Acceptance Criteria

## AC-001 — TASK-003 foundation preserved

Approved Supabase client/config/type foundation remains intact.

## AC-002 — No deprecated auth helpers

No `@supabase/auth-helpers-*` package/import is introduced.

## AC-003 — Email/password scope

Authentication implementation supports email + password only.

## AC-004 — No profile fields in signup

Signup sends no application profile/role metadata.

## AC-005 — Sign-up page

`/sign-up` exists with email/password/confirm-password fields.

## AC-006 — Sign-in page

`/sign-in` exists with email/password fields.

## AC-007 — Check-email page

`/sign-up/check-email` exists and is non-enumerating.

## AC-008 — Account page

`/account` exists as a minimal protected page.

## AC-009 — Sign-up validation

Server-side Zod validation covers email/password/confirmation.

## AC-010 — Sign-in validation

Server-side validation covers email/password.

## AC-011 — Password not transformed

Passwords are not trimmed/lowercased/logged.

## AC-012 — Sign-up SDK call

Signup uses `supabase.auth.signUp()` with email/password only.

## AC-013 — Confirmation-required signup handled

Successful signup with no session routes to check-email behavior.

## AC-014 — Immediate-session signup handled

Successful signup with session routes to authenticated destination.

## AC-015 — Sign-in SDK call

Signin uses `supabase.auth.signInWithPassword()`.

## AC-016 — Sign-out local scope

Signout explicitly uses `{ scope: "local" }`.

## AC-017 — Sign-out redirect

Successful signout returns user to sign-in flow.

## AC-018 — Next.js 16 Proxy

Root `proxy.ts` exists; no auth `middleware.ts` is introduced.

## AC-019 — Dedicated Proxy Supabase helper

Request/response cookie plumbing is isolated in a clear server helper.

## AC-020 — Proxy request scoped

Proxy Supabase client is created per request, not globally.

## AC-021 — Current cookie adapter

Proxy uses current `getAll`/`setAll` adapter only.

## AC-022 — Proxy calls `getClaims`

Auth refresh/trust path calls `auth.getClaims()`.

## AC-023 — No `getSession` auth trust

No protected-route/Proxy identity decision trusts `getSession()`.

## AC-024 — Proxy cookie propagation

Refreshed cookies are preserved on normal responses.

## AC-025 — Redirect cookie propagation

Refreshed cookies are preserved when Proxy returns a redirect.

## AC-026 — Protected route redirect

Signed-out `/account` redirects to sign-in with safe return target.

## AC-027 — Protected server verification

`/account` independently verifies identity server-side.

## AC-028 — Proxy not sole authorization layer

Protected Server Component does not rely only on Proxy redirect.

## AC-029 — Guest auth route UX

Authenticated requests to sign-in/sign-up are handled coherently (e.g. account redirect).

## AC-030 — Safe redirect helper

`next` targets are validated as same-origin internal paths.

## AC-031 — Open redirect tests

External/scheme-relative/backslash redirect payloads are rejected.

## AC-032 — Confirmation route

`/auth/confirm` route exists.

## AC-033 — Confirmation uses `verifyOtp`

Supported token-hash confirmation uses `auth.verifyOtp()`.

## AC-034 — Confirmation type allow-list

Arbitrary OTP types are not blindly accepted.

## AC-035 — Confirmation token removed

Successful confirmation redirect does not retain token hash in final URL.

## AC-036 — Confirmation failure safe

Confirmation failures use a stable non-sensitive error route/code.

## AC-037 — Auth error page

Public auth error page exists and does not render arbitrary raw errors.

## AC-038 — User enumeration resistance

Public auth messages do not deliberately expose account existence.

## AC-039 — No raw auth secrets in logs/UI

Passwords/tokens/cookie values/token hashes are not logged or rendered.

## AC-040 — No service-role/admin client

No elevated Supabase key/client introduced.

## AC-041 — Local confirmations disabled

Local Supabase Auth email confirmations remain disabled for deterministic reduced-stack development.

## AC-042 — Reduced local stack preserved

TASK-003 reduced `supabase:start` profile remains functional and does not add Mailpit solely for TASK-004.

## AC-043 — No business migration

No profile/user/business application table is introduced.

## AC-044 — Seed remains safe

No fake users/passwords inserted into `supabase/seed.sql` or `auth.users`.

## AC-045 — Generated DB type discipline

`database.types.ts` is not manually edited or fabricated.

## AC-046 — Auth unit tests network-free

`npm test` does not require Supabase/network/container runtime.

## AC-047 — Validation tests

Meaningful signup/signin validation coverage exists.

## AC-048 — Action tests

Sign-up/sign-in/sign-out Server Actions have meaningful mocked boundary tests.

## AC-049 — Proxy tests

Proxy route/cookie/getClaims behavior has meaningful tests.

## AC-050 — Confirmation tests

Confirmation route has success/failure/input-safety unit coverage.

## AC-051 — Local auth E2E workflow

Separate local Supabase-backed auth E2E script/config exists.

## AC-052 — Auth E2E protected redirect

Local auth E2E verifies signed-out `/account` protection.

## AC-053 — Auth E2E signup/session

Local auth E2E verifies signup creates an authenticated session under local confirmation-disabled config.

## AC-054 — Auth E2E signout/signin

Local auth E2E verifies signout, renewed protection, and sign-in.

## AC-055 — Default E2E preserved

Existing credential-free browser E2E remains green and does not require Supabase.

## AC-056 — Build without `.env.local`

`npm run build` passes without Supabase local credentials.

## AC-057 — Quality gates

Format, lint, typecheck, unit tests, and production build pass.

## AC-058 — Documentation

`docs/AUTHENTICATION.md`, README, and AGENTS accurately match implementation.

## AC-059 — No hosted mutation

No `supabase login/link/db push` or hosted Auth configuration mutation occurs.

## AC-060 — TASK-005 not started

No Profiles/RBAC/business identity modeling is implemented.

---

# 88. Definition of Done

TASK-004 is DONE only when:

1. AC-001 through AC-060 pass;
2. email/password sign-up works against local Supabase;
3. email/password sign-in works against local Supabase;
4. current-session sign-out works;
5. `/account` is genuinely protected;
6. session refresh Proxy is implemented with current SSR cookie handling;
7. `getClaims()` is used for trusted server identity checks;
8. open redirects are prevented;
9. unit tests remain network-free;
10. separate local auth E2E passes;
11. existing default browser E2E passes;
12. format/lint/typecheck/unit/build are green;
13. build after local E2E is green;
14. no real secret appears in Git diff;
15. no hosted Supabase project was mutated;
16. no profile/role/business table was added;
17. Developer reports no unresolved blocker;
18. independent Reviewer returns `APPROVE`;
19. TASK-005 has not started.

If the Developer Agent cannot access the authoritative Windows Podman/WSL runtime, it must clearly separate:

```text
REPOSITORY-VERIFIED
HOST-VERIFIED
UNVERIFIED
```

results rather than deleting valid host-generated files or falsely reporting runtime failure.

Host evidence supplied by the user may satisfy runtime-only criteria during independent review when the Agent sandbox genuinely cannot access host Podman.

---

# 89. Developer Agent Prompt

You are the Developer Agent for **Elumi360 TASK-004 — Authentication Foundation**.

Repository root:

```text
C:\Elumi360
```

Canonical specification:

```text
C:\Elumi360\specs\phase-00\TASK-004.md
```

TASK-001, TASK-002, and TASK-003 are complete, independently APPROVED, committed, and tagged.

TASK-003 commit/tag state includes:

```text
task-003-complete
```

TASK-005 is Profiles and must **not** be started.

## Before changing code

1. Run:

```bash
git rev-parse --show-toplevel
```

Expected:

```text
C:/Elumi360
```

2. Run:

```bash
git status --short
```

Expected at task start:

```text
clean working tree
```

3. Read the complete TASK-004 specification.
4. Read the existing TASK-003 Supabase implementation and docs.
5. Inspect:

```text
src/lib/supabase/client.ts
src/lib/supabase/server.ts
src/config/env/public.ts
src/types/database.types.ts
supabase/config.toml
package.json
playwright.config.*
.github/workflows/ci.yml
AGENTS.md
```

6. Preserve TASK-001/002/003 behavior.

## Implementation requirements

Implement only TASK-004.

### Core auth

- email + password sign-up;
- email + password sign-in;
- current-session sign-out using explicit local scope;
- minimal `/account` protected page;
- minimal `/sign-up`, `/sign-in`, `/sign-up/check-email`, `/auth/error` UI;
- `/auth/confirm` token-hash confirmation endpoint;
- Zod validation;
- normalized non-enumerating errors.

### SSR auth

- use existing `@supabase/ssr` clients;
- create Next.js 16 `proxy.ts`;
- do not create `middleware.ts`;
- add dedicated Proxy Supabase helper;
- use only `getAll`/`setAll` cookie adapters;
- call `auth.getClaims()` for identity verification;
- never use `getSession()` as proof of identity;
- preserve refreshed cookies on redirects;
- keep Proxy request-scoped.

### Route security

- protect `/account`;
- sanitize `next` return paths;
- reject open redirects;
- independently verify identity inside protected server route;
- do not rely solely on Proxy.

### Local Auth config

- keep email signup enabled;
- keep local email confirmations disabled;
- keep TASK-003 reduced Supabase startup profile;
- do not enable Mailpit for TASK-004;
- do not add OAuth/SMS providers;
- do not add SMTP credentials.

### Testing

Unit tests must remain network-free.

Add meaningful tests for:

- auth validation;
- safe redirects;
- sign-up action;
- sign-in action;
- sign-out action;
- verified claims helper;
- Proxy cookies/redirects/getClaims;
- confirmation route;
- minimal form behavior where useful.

Add a separate local Supabase-backed Playwright auth workflow that does not run in the default credential-free CI suite.

Auth E2E must test:

```text
signed-out /account redirect
signup
account access
signout
account protected again
signin
invalid-credential safe error
```

Create local E2E users only through normal sign-up.

Do not create an admin client for tests.

### Documentation

Create/update:

```text
docs/AUTHENTICATION.md
README.md
AGENTS.md
```

Document exact scripts and local prerequisites.

## Strict boundaries

Do NOT implement:

```text
Profiles
parent/provider models
roles
RBAC
business tables
business RLS
password reset
OAuth
magic links
OTP login
phone auth
MFA
passkeys
admin client
service-role key
hosted Supabase mutation
```

Do not add profile values to user metadata.

Do not create a `profiles` table.

Do not seed `auth.users`.

Do not manually edit generated `database.types.ts`.

## Runtime/environment constraints

The authoritative Windows host uses Podman/WSL and a reduced Supabase local stack.

The Agent execution sandbox may not have access to host Podman.

If your environment cannot access the runtime:

- do not install/reconfigure Docker/Podman;
- do not delete authoritative generated files;
- do not fabricate runtime PASS;
- report runtime checks separately as unavailable in your sandbox;
- allow user-supplied host evidence to remain distinct from repository-local validation.

Known Windows test-runner constraint:

Before interpreting Vitest failures, confirm:

```bash
node -p "process.cwd()"
```

resolves to:

```text
C:\Elumi360
```

with uppercase `C:`.

A confirmed Vitest Windows drive-letter casing bug can cause suite-collection failures from lowercase `c:\Elumi360`.

Do not rewrite application/test architecture to work around that external casing bug.

## Repository-local validation

Run:

```bash
npm run format:check
npm run lint
npm run typecheck
npm test
npm run build
```

All must PASS.

Run existing credential-free browser E2E exactly according to the approved local workflow.

It must remain green.

Run build again after E2E.

## Host/local Supabase validation

On an environment that can access the local runtime:

```bash
npm run supabase:start
npm run supabase:status
npm run db:reset
```

Configure ignored `.env.local` manually with the local URL + publishable key if not already present.

Then start the application server and run:

```bash
npm run test:e2e:auth
```

Expected: all auth E2E tests PASS.

Then stop app server and clean local test users/state with:

```bash
npm run db:reset
```

Finally:

```bash
npm run supabase:stop
```

Do not use hosted Supabase.

## Completion report

Return a complete TASK-004 Developer Completion Report containing:

1. status;
2. files created;
3. files modified;
4. dependencies changed;
5. auth architecture;
6. Proxy architecture;
7. route classification;
8. sign-up behavior;
9. sign-in behavior;
10. sign-out behavior;
11. confirmation behavior;
12. safe redirect behavior;
13. local Auth config;
14. security review;
15. unit tests added/results;
16. default E2E results;
17. local auth E2E results;
18. format/lint/typecheck/build results;
19. CI impact;
20. explicit AC-001 through AC-060 PASS/FAIL/HOST-VERIFIED;
21. known issues/blockers.

Do not mark complete if a required criterion genuinely fails.

Do not begin TASK-005.

---

# 90. Independent Reviewer Focus

The independent Reviewer performs a read-only first pass.

Reviewer must specifically inspect the following high-risk areas.

## A. Scope

- no profiles;
- no role/RBAC system;
- no business tables;
- no OAuth/MFA/password reset;
- no admin client;
- no TASK-005 implementation.

## B. Next.js 16 architecture

- `proxy.ts`, not auth `middleware.ts`;
- matcher scope is deliberate;
- existing public homepage/health remain credential-free;
- Proxy does not become a catch-all business middleware layer.

## C. Supabase SSR correctness

- current `@supabase/ssr` only;
- `getAll/setAll` adapters;
- request-scoped clients;
- async server cookie APIs preserved;
- `getClaims()` used for trusted identity;
- `getSession()` not trusted;
- no deprecated auth helpers.

## D. Cookie integrity

- request cookies updated correctly;
- response cookies updated correctly;
- redirect responses retain refreshed cookies;
- no cookie/header overwrite that terminates sessions unexpectedly.

## E. Authorization defense in depth

- `/account` independently verifies identity;
- Proxy is not the only enforcement point.

## F. Open redirect security

Test/scrutinize:

```text
//evil.example
https://evil.example
\\evil.example
javascript:...
```

Ensure fallback stays internal.

## G. Auth actions

- Server Actions;
- validation before SDK call;
- no password transforms;
- sign-out local scope;
- normalized errors;
- no enumeration leak;
- no raw session/token returned to UI.

## H. Confirmation route

- type allow-list;
- token-hash verification;
- safe `next`;
- token removed from final URL;
- stable error route;
- no token logging.

## I. Local config

- email confirmations disabled locally;
- no Mailpit requirement;
- reduced TASK-003 profile preserved;
- no provider/SMTP secrets.

## J. Test architecture

- unit tests network-free;
- default Playwright remains credential-free;
- Supabase-backed auth E2E is separate;
- test user created through public flow, not admin API.

## K. Environment/build

- `npm run build` works without `.env.local`;
- no eager Supabase config access on import;
- `/` and `/api/health` remain usable without local Supabase.

## L. Secrets

Search for:

```text
sb_secret_
service_role
SUPABASE_SERVICE_ROLE
password literals outside explicit fake local test data
access_token
refresh_token
```

Distinguish harmless type/property names from actual leaked values.

Confirm no `.env.local` is tracked.

## M. Quality gates

Run:

```bash
npm run format:check
npm run lint
npm run typecheck
npm test
npm run build
```

On Windows first verify uppercase repository path before judging Vitest results.

Run existing default E2E.

If Reviewer environment can access local Supabase, independently run local auth E2E.

If it cannot, use `HOST-VERIFIED` only for genuinely runtime-dependent ACs when valid host evidence is provided.

## N. Acceptance criteria

Report every AC-001 through AC-060 as:

```text
PASS
FAIL
HOST-VERIFIED
```

Use `HOST-VERIFIED` only when the criterion truly requires the authoritative host runtime.

Do not mark a repository-inspectable criterion HOST-VERIFIED merely for convenience.

## O. Findings severity

Classify findings:

```text
CRITICAL
HIGH
MEDIUM
LOW
```

Final verdict must be exactly:

```text
APPROVE
```

or:

```text
CHANGES REQUIRED
```

First pass is read-only.

---

# 91. Expected Outcome

At the end of TASK-004, the system should look like:

```text
Anonymous visitor
      │
      ├── /                    public
      ├── /sign-up            email/password
      └── /sign-in            email/password

Authentication request
      │
      ▼
Server Action
      │
      ▼
Supabase Auth
      │
      ▼
SSR cookies

Subsequent authenticated request
      │
      ▼
Next.js 16 proxy.ts
      │
      ├── refresh/verify with getClaims()
      ├── preserve cookies
      └── protected-route UX redirect
      │
      ▼
/account Server Component
      │
      └── independently verifies claims
```

The repository should contain authentication infrastructure but still intentionally have:

```text
NO profile table
NO provider/parent profile
NO roles
NO RBAC
NO business tables
NO business RLS
NO OAuth
NO magic link
NO password reset
NO MFA
NO admin/service-role client
NO hosted Supabase mutation
```

That is the intended boundary.

TASK-005 can then introduce Profiles on top of a stable authenticated identity primitive rather than mixing profile design into authentication.

---

# Appendix A — Canonical Local Validation Sequence

Authoritative Windows host, from uppercase drive path:

```bat
C:
cd \Elumi360
node -p "process.cwd()"
```

Expected:

```text
C:\Elumi360
```

Repository gates:

```bat
npm run format:check
npm run lint
npm run typecheck
npm test
npm run build
```

Existing credential-free E2E:

Terminal 1:

```bat
npm run dev:e2e
```

Terminal 2:

```bat
npm run test:e2e
```

Stop Terminal 1 with Ctrl+C.

Then:

```bat
npm run build
```

Local Auth integration:

```bat
npm run supabase:start
npm run supabase:status
npm run db:reset
```

Ensure ignored `.env.local` contains only the required local public Supabase URL and publishable key for application Auth.

Start application E2E server, then:

```bat
npm run test:e2e:auth
```

After completion:

```bat
npm run db:reset
npm run supabase:stop
```

Never run this cleanup sequence against a linked remote project.

---

# Appendix B — Security Checklist

Before TASK-004 review, answer YES to all:

- [ ] No real secret/service-role key committed.
- [ ] No password logged.
- [ ] No token hash logged.
- [ ] No access/refresh token rendered.
- [ ] No auth cookie value logged.
- [ ] No raw Supabase error object rendered.
- [ ] No open redirect.
- [ ] No `getSession()` authorization decision.
- [ ] `getClaims()` protects server identity decisions.
- [ ] Proxy redirects preserve refreshed cookies.
- [ ] `/account` performs its own server identity check.
- [ ] Signout scope is explicitly local.
- [ ] No user enumeration lookup was added.
- [ ] No profile/role metadata in signup.
- [ ] No admin client.
- [ ] No `auth.users` seed.
- [ ] No profile migration.
- [ ] No OAuth/MFA/reset scope creep.
- [ ] `.env.local` ignored.
- [ ] Default CI remains hosted-credential free.
- [ ] Existing E2E remains Supabase independent.

---

# Appendix C — Developer Completion Report Template

```text
# TASK-004 Developer Completion Report

## Status
PASS / BLOCKED

## A. Repository root
C:/Elumi360

## B. Files created
...

## C. Files modified
...

## D. Dependencies
...

## E. Authentication architecture
...

## F. Proxy/session refresh architecture
...

## G. Route policy
Public:
...
Guest auth:
...
Protected:
...

## H. Sign-up
...

## I. Sign-in
...

## J. Sign-out
...

## K. Confirmation flow
...

## L. Safe redirects
...

## M. Local Supabase Auth config
...

## N. Security review
...

## O. Unit tests
...

## P. Default E2E
...

## Q. Local Auth E2E
...

## R. Quality gates
format: ...
lint: ...
typecheck: ...
unit: ...
build: ...
build after E2E: ...

## S. Acceptance criteria
AC-001 — PASS/FAIL/HOST-VERIFIED
...
AC-060 — PASS/FAIL/HOST-VERIFIED

## T. Known issues
...

TASK-005 was not started.
```

---

# Appendix D — Reviewer Report Template

```text
# TASK-004 Independent Review Report

## A. Findings
CRITICAL:
HIGH:
MEDIUM:
LOW:

## B. Architecture verification
...

## C. Security verification
...

## D. Quality gates
...

## E. Runtime evidence
...

## F. Acceptance criteria
AC-001 — PASS/FAIL/HOST-VERIFIED
...
AC-060 — PASS/FAIL/HOST-VERIFIED

## G. Residual risks
...

Final verdict:
APPROVE
or
CHANGES REQUIRED
```
