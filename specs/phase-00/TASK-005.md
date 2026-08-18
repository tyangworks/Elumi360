# Elumi360 — TASK-005 Profiles Foundation

**Task ID:** TASK-005  
**Phase:** Phase 00 — Engineering Foundation  
**Status:** READY FOR DEVELOPMENT  
**Depends on:** TASK-004 — Authentication Foundation (APPROVED + COMMITTED `d1607b2` + TAGGED `task-004-complete`)  
**Next task:** Per Master Task Index; TASK-005 must not start it  
**Repository root:** `C:\Elumi360`  
**Canonical specification path:** `C:\Elumi360\specs\phase-00\TASK-005.md`  
**Reference date:** 2026-08-18

---

# 1. Objective

Establish the first application-owned user profile boundary for Elumi360 on top of the authenticated Supabase identity completed in TASK-004.

TASK-005 must make the application capable of reliably answering:

> For this verified authenticated user, what is the application's private account profile, and can that user read/update only the profile fields they own?

The task must introduce:

- one application-owned `public.profiles` row per Supabase Auth user;
- deterministic profile creation for new Auth users;
- deterministic backfill for Auth users that existed before the migration;
- strict Row Level Security;
- minimal database grants;
- a private, owner-only profile model;
- one optional `display_name` field;
- server-side profile loading;
- server-side profile update;
- a protected `/account/profile` page;
- minimal account-page integration;
- generated database type regeneration;
- migration/RLS validation against local Supabase;
- network-free unit tests;
- separate local profile/RLS integration validation;
- separate local profile browser E2E;
- documentation and agent guardrails.

TASK-005 deliberately stops before:

- parent identities;
- provider identities;
- organizations;
- provider staff membership;
- family records;
- students/children;
- roles;
- RBAC;
- permissions;
- provider onboarding;
- parent onboarding;
- public profiles;
- provider pages;
- avatars/storage;
- phone numbers;
- addresses;
- locale systems;
- notification preferences;
- billing;
- subscriptions;
- programs/classes;
- CRM;
- business data.

TASK-004 explicitly reserved Profiles for TASK-005. This task now owns that boundary, but it must not use Profiles as a shortcut to prebuild later business identity models.

---

# 2. Current Architectural Baseline

At the start of TASK-005, Elumi360 has an approved foundation consisting of:

- Next.js `16.3.1` App Router;
- React;
- strict TypeScript;
- Tailwind CSS;
- shadcn/ui;
- Vitest + React Testing Library;
- Playwright;
- GitHub Actions Linux CI;
- TASK-002 typed runtime configuration;
- TASK-003 Supabase browser/server SSR client factories;
- `@supabase/supabase-js`;
- `@supabase/ssr`;
- project-pinned Supabase CLI;
- local Supabase project under `supabase/`;
- imperative SQL migrations under `supabase/migrations/`;
- safe generated DB type workflow;
- reduced local Supabase runtime;
- TASK-004 email/password authentication;
- cookie-backed SSR sessions;
- Next.js 16 root `proxy.ts`;
- trusted server identity using `auth.getClaims()`;
- protected `/account`;
- safe internal redirect handling;
- confirmation-capable hosted Auth route;
- no service-role/admin client;
- no application schema tables yet;
- modular-monolith repository structure.

TASK-005 must preserve all approved TASK-001 through TASK-004 behavior unless this specification explicitly extends it.

---

# 3. Official Reference Baseline

Implementation decisions in this specification are aligned with current official Supabase and Next.js guidance available on **2026-08-18**.

Developer and Reviewer must prefer the installed package types and current official documentation if an API signature differs from an example in this specification.

Relevant official reference topics:

- Supabase Auth — User Management;
- Supabase — Row Level Security;
- Supabase — Securing the Data API;
- Supabase — Database Functions;
- Supabase — Postgres Triggers;
- Supabase — Generating TypeScript Types;
- Supabase Auth + RLS;
- Next.js — Server Actions / Server Functions;
- Next.js — Server Components;
- Next.js 16 — Proxy;
- React/Next.js form behavior.

Binding facts for TASK-005:

1. Supabase recommends an application table such as `public.profiles` when application user data must be exposed through the Data API.
2. A profile table may reference the primary key of `auth.users`; `on delete cascade` is the intended integrity pattern.
3. Tables in an exposed schema such as `public` require explicit RLS review.
4. Grants and RLS are separate security layers; both must be configured.
5. Supabase recommends limiting client roles to only the privileges they need.
6. `auth.uid()`-based policies should target `authenticated`, not rely on a public policy.
7. Wrapping fixed JWT helper calls as `(select auth.uid())` is an accepted RLS performance pattern.
8. A trigger on `auth.users` can create an application profile, but a broken trigger can break sign-up and therefore must be integration-tested.
9. `SECURITY DEFINER` functions must use a controlled `search_path`; an empty search path requires schema-qualified relations.
10. Database functions are executable by broad roles by default on many Supabase projects unless execution is explicitly revoked.
11. Generated `Database` types must come from the actual local schema, not manual editing.
12. `auth.getClaims()` remains the trusted application identity boundary established in TASK-004.

---

# 4. Profiles Scope Summary

TASK-005 Profiles is intentionally narrow:

```text
Authentication identity:  Supabase auth.users / verified JWT sub
Application identity:     public.profiles
Relationship:             one profile row per Auth user
Profile primary key:      auth user UUID
Editable field:           display_name only
Private/public:            private owner-only
Email storage:             Auth only; NOT duplicated into profiles
Profile creation:          database trigger + migration backfill
Read authorization:        RLS + verified server identity
Update authorization:      RLS + verified server identity
Client role:               authenticated
Admin/service role:        none
Business role:             none
Parent/provider identity:  none
```

The profile is an account-level application record, not a provider page, parent record, family record, public directory identity, or authorization role.

---

# 5. Explicit Out-of-Scope Features

Do **not** implement any of the following in TASK-005:

```text
parent table
parents table
provider table
providers table
organization table
organizations table
organization membership
staff membership
family table
families table
student table
students table
child profile
dependent profile
provider claim flow
provider onboarding
parent onboarding
role column
account_type column
user_type column
permissions
RBAC
ABAC
custom JWT claims
app_metadata roles
user_metadata roles
admin dashboard
public user directory
public profile route
public display-name search
profile slug
username/handle
avatar
Supabase Storage bucket
photo upload
phone number
address
postal code
city
timezone preference
locale preference
language preference
notification preference
marketing consent
terms-acceptance ledger
birth date
gender
provider business name
company name
family name
subscription plan
billing entitlement
Stripe customer
account deletion
email change
password change
password reset
OAuth
MFA
magic link
programs
sessions/classes
CRM
payments
reviews
```

Do not add placeholder columns for later tasks.

---

# 6. Architectural Decision Register

TASK-005 makes the following binding decisions.

## D-001 — `public.profiles` is the application account-profile table

Create exactly one core profile table:

```text
public.profiles
```

Do not create competing tables such as:

```text
users
user_profiles
accounts
members
parents
providers
```

for the same purpose.

## D-002 — Profile ID equals the Supabase Auth user ID

`profiles.id` is the user's Auth UUID.

The application must not invent a second user identifier for Profiles.

## D-003 — Profile is private by default

A signed-in user may read only their own profile.

No anonymous profile read exists in TASK-005.

No profile is public merely because the table lives in `public`.

## D-004 — Only `display_name` is application-editable

TASK-005 introduces one optional human-facing profile field:

```text
display_name
```

Do not add first/last-name assumptions or business identity fields.

## D-005 — Email remains Auth-owned

Do not duplicate email into `public.profiles`.

Email may be rendered read-only from verified Auth identity where useful.

TASK-005 must not implement email editing.

## D-006 — Database owns profile row creation

New Auth users receive their profile row automatically via an `auth.users` insert trigger.

The application UI does not accept a client-supplied profile owner UUID to create rows.

## D-007 — Existing users are backfilled

The migration must create profile rows for any existing `auth.users` records, idempotently.

## D-008 — RLS + grants both enforce access

Do not treat RLS policies as a replacement for database privileges.

Use explicit least-privilege grants and RLS.

## D-009 — Authenticated users cannot insert/delete profile rows

Profile lifecycle is tied to Auth lifecycle.

The authenticated Data API role gets no normal `INSERT` or `DELETE` privilege on `profiles`.

## D-010 — Authenticated users can update only `display_name`

Do not grant authenticated users update permission for:

```text
id
created_at
updated_at
```

## D-011 — RLS is owner-only

Select/update policies compare the current verified DB Auth UID to `profiles.id`.

## D-012 — No service-role/admin client

TASK-005 must continue operating without application service-role or secret-key clients.

## D-013 — Server application logic never accepts profile owner ID from the form

Current profile identity is derived server-side from verified Auth claims.

## D-014 — Profile data is not authorization role data

`display_name` must never be used as a permission or role.

## D-015 — Database types are regenerated

The migration changes the schema, so `src/types/database.types.ts` must be regenerated from local Supabase and committed.

## D-016 — Local RLS validation is mandatory

Because TASK-005 introduces the first application table and first business-data RLS boundary, local integration validation is a completion requirement.

---

# 7. Identity Model

TASK-005 establishes:

```text
Supabase Auth user
       │
       │  same UUID
       ▼
public.profiles
```

The two concepts remain distinct:

```text
Auth user
= authentication identity / credentials / session

Profile
= application-owned private account presentation data
```

Do not store passwords, session tokens, auth provider identities, or email credentials in `profiles`.

---

# 8. Future Identity Model Boundary

TASK-005 must leave room for future models without pretending they already exist.

Future conceptual relationships may eventually resemble:

```text
auth.users
    │
    ▼
profiles
    │
    ├── future family/person relationships
    └── future provider/staff relationships
```

But TASK-005 creates only:

```text
auth.users → profiles
```

No additional relationship tables are allowed.

---

# 9. Profile Data Classification

`display_name` is user-supplied account profile data.

Treat it as:

- private application data;
- potentially personally identifying;
- untrusted input;
- renderable only through normal React escaping;
- not suitable for HTML injection;
- not suitable for authorization;
- not a public directory value in TASK-005.

Do not log profile values unnecessarily.

---

# 10. Canonical Table

Create:

```sql
public.profiles
```

Required logical columns:

```text
id            uuid         primary key / auth user FK
display_name  text         nullable
created_at    timestamptz  not null / DB default
updated_at    timestamptz  not null / DB default
```

Do not add extra columns without an explicit specification amendment.

---

# 11. Primary Key / Foreign Key

`profiles.id` must:

- be `uuid`;
- be `NOT NULL`;
- be the primary key;
- reference the primary key of `auth.users`;
- use `ON DELETE CASCADE`.

Conceptually:

```sql
id uuid primary key references auth.users(id) on delete cascade
```

Do not reference non-primary managed Auth columns.

---

# 12. No Duplicate Email Column

The migration must not create:

```text
profiles.email
profiles.email_address
profiles.login_email
```

Reason:

- Auth owns the credential identity;
- email can change independently in future;
- duplication creates synchronization and privacy problems;
- Profile does not need email for owner lookup.

Account UI may display the verified email claim separately.

---

# 13. `display_name` Semantics

`display_name` is:

- optional;
- Unicode-capable;
- intended as a neutral application display label;
- not a legal-name field;
- not a provider/business name;
- not necessarily unique;
- not searchable publicly in TASK-005.

Maximum logical length:

```text
80 characters
```

Blank user input normalizes to `NULL`.

---

# 14. Display Name Database Constraint

The database must reject values that violate the canonical normalized shape.

A non-null `display_name` should satisfy:

- length at least 1;
- length at most 80;
- no leading/trailing whitespace;
- no control characters.

Application validation must implement the same business rule.

Do not rely only on HTML `maxlength`.

---

# 15. Display Name Normalization

Server-side application normalization:

```text
input string
→ trim surrounding whitespace
→ if empty: null
→ otherwise validate max length/control characters
→ persist normalized value
```

Do not lowercase names.

Do not collapse meaningful interior spaces unless a later UX decision requires it.

---

# 16. Timestamps

Required:

```text
created_at timestamptz not null default now()
updated_at timestamptz not null default now()
```

The client must not supply these timestamps.

---

# 17. Updated-At Invariant

A database trigger must update:

```text
updated_at
```

whenever a profile row is updated.

The user should not have direct column privilege to write `updated_at`.

Do not trust a client-provided timestamp.

---

# 18. Profile Creation Trigger

Create a narrowly scoped trigger function that runs after insertion into:

```text
auth.users
```

and inserts:

```text
public.profiles(id = new.id)
```

No profile values are copied from Auth metadata.

The trigger must not depend on:

```text
raw_user_meta_data
raw_app_meta_data
email
phone
provider identity
role
```

This preserves the TASK-004 decision not to turn Auth metadata into the application profile database.

---

# 19. Trigger Function Security

The Auth-user profile-creation function must use a safe privilege model.

If `SECURITY DEFINER` is used, require:

```text
security definer
set search_path = ''
```

and fully schema-qualified relation names inside the function.

The function must be minimal enough for independent security review.

---

# 20. Trigger Function Execute Privileges

Database functions may otherwise be callable over the Data API.

Explicitly revoke direct execution of internal trigger helper functions from roles that do not need to call them, including:

```text
public
anon
authenticated
```

The trigger may invoke the function internally.

No RPC endpoint should be intentionally created for profile lifecycle.

---

# 21. Trigger Failure Risk

A broken `auth.users` trigger can break sign-up.

Therefore the following are mandatory before TASK-005 can close:

- `db:reset`;
- DB lint;
- fresh local user sign-up;
- confirmation that the profile row is created;
- existing TASK-004 Auth E2E remains green.

Do not accept trigger code based on static review alone.

---

# 22. Existing-User Backfill

The migration must idempotently ensure existing Auth users receive profile rows.

Conceptually:

```sql
insert into public.profiles (id)
select id
from auth.users
on conflict (id) do nothing;
```

Use the exact valid SQL suitable for the installed local Postgres schema.

Do not copy Auth metadata during backfill.

---

# 23. Backfill Ordering

The migration must be ordered so that:

1. the table exists;
2. required constraints exist;
3. existing Auth users can be backfilled;
4. the new-user trigger is installed safely;
5. RLS/grants are final before normal Data API access.

Avoid race-prone or partially exposed states in the migration.

---

# 24. Auth User Deletion Relationship

`ON DELETE CASCADE` ensures a future Auth-user deletion removes the profile row.

TASK-005 does **not** implement account deletion UI or admin deletion code.

Do not add an application delete action for Profiles.

---

# 25. Row Level Security Requirement

Enable RLS explicitly:

```sql
alter table public.profiles enable row level security;
```

Do not assume Dashboard defaults because the table is created by migration SQL.

---

# 26. Data API Grant Baseline

Take back broad automatic grants where necessary.

At minimum:

```text
anon:
  no profile table access

authenticated:
  SELECT
  UPDATE(display_name) only

INSERT:
  not granted to normal authenticated users

DELETE:
  not granted to normal authenticated users
```

Do not grant broad `ALL`.

---

# 27. Anonymous Access

The `anon` Postgres role must not be able to:

- select profiles;
- insert profiles;
- update profiles;
- delete profiles.

No anonymous RLS policy exists.

---

# 28. Authenticated Select Grant

Authenticated users need `SELECT` access to query their own row through RLS.

Grant only what is needed.

---

# 29. Authenticated Update Grant

Authenticated users may update only:

```text
display_name
```

Use column-level update privilege if supported as expected by the local Supabase/Postgres stack.

Do not give authenticated users table-wide update privileges merely because RLS exists.

---

# 30. No Authenticated Insert Grant

Normal users must not create arbitrary profile rows.

Creation belongs to:

```text
auth.users trigger
```

No application form should create a profile by user-supplied UUID.

---

# 31. No Authenticated Delete Grant

Normal users must not delete only the application profile while leaving the Auth identity active.

No delete policy or normal delete privilege is required.

---

# 32. Owner Select Policy

Create a SELECT policy scoped to:

```text
TO authenticated
```

The owner predicate must be equivalent to:

```sql
(select auth.uid()) = id
```

Do not create a public `FOR ALL` policy.

---

# 33. Owner Update Policy

Create an UPDATE policy scoped to:

```text
TO authenticated
```

Both the existing-row `USING` and new-row `WITH CHECK` ownership invariants must bind the row to the current Auth user.

Conceptually:

```sql
using ((select auth.uid()) = id)
with check ((select auth.uid()) = id)
```

Even though `id` is not update-granted, retain `WITH CHECK` as defense in depth.

---

# 34. RLS Performance Discipline

`id` is the primary key and therefore already indexed.

Do not add a redundant index solely for the RLS predicate.

When application code queries current profile, explicitly filter by the verified user ID rather than selecting the whole table and relying on RLS as an application filter.

---

# 35. No Role/RBAC Policy

Do not write RLS involving:

```text
role
account_type
is_provider
is_parent
permissions
app_metadata
custom claims
subscription plan
```

Owner equality is the only TASK-005 profile authorization rule.

---

# 36. Migration File

Create exactly the migration(s) legitimately required by Profiles using the existing CLI workflow.

Preferred command:

```bash
npm run db:migration:new -- create_profiles
```

Use the Supabase timestamp naming convention.

Do not create migration names such as:

```text
fix
update
new_sql
migration1
```

---

# 37. Migration Source of Truth

Schema changes must exist in committed migration SQL.

Do not rely on:

- manual Studio table creation;
- dashboard-only policies;
- dashboard-only grants;
- local SQL experiments not captured in migration.

Studio may be used only for inspection.

---

# 38. Seed Policy

Do not seed fake users into:

```text
auth.users
```

Do not add profile rows whose Auth users do not exist.

`supabase/seed.sql` may remain comment-only or receive comments explaining that Profiles are generated from Auth users during runtime/integration tests.

No real personal data.

---

# 39. Generated Database Types

After migration application:

```bash
npm run db:types
```

must regenerate:

```text
src/types/database.types.ts
```

The generated type should now contain the `profiles` table.

Do not manually edit generated output.

Do not fabricate the type while Supabase is unavailable.

---

# 40. Generated Type Review

Developer and Reviewer must inspect the generated diff and confirm:

- `profiles` appears;
- column nullability matches migration;
- no unexpected business tables appeared;
- no unrelated generated churn was introduced.

---

# 41. Profile Domain Module

Create a focused modular-monolith boundary such as:

```text
src/modules/profiles/
```

Recommended responsibilities:

```text
validation.ts
errors.ts
actions.ts
server.ts
components/profile-form.tsx
__tests__/
```

Exact filenames may differ if equally clear.

Do not mix provider/family modules into Profiles.

---

# 42. Server-Only Profile Reader

Create a server-only helper for current profile access.

Conceptually:

```text
getCurrentProfile()
```

It accepts **no client-provided user ID**.

Flow:

```text
request
→ existing verified identity helper
→ verified JWT sub
→ request-scoped Supabase server client
→ profiles query filtered by id = sub
→ RLS
→ typed profile result
```

---

# 43. Reuse TASK-004 Verified Identity

Do not duplicate authentication trust logic.

Reuse the existing TASK-004 server identity helper that relies on:

```text
auth.getClaims()
```

Do not switch profile authorization to `getSession()`.

---

# 44. No Client-Supplied Owner ID

The following is forbidden:

```text
updateCurrentProfile({ userId, displayName })
```

The mutation payload must not determine ownership.

Correct conceptual shape:

```text
updateCurrentProfile({ displayName })
```

Ownership is derived server-side.

---

# 45. Explicit Profile Query Filter

Even with RLS, query the current profile using the verified UUID:

```text
.eq("id", verifiedUserId)
```

Do not issue an unfiltered profile-table select and then pick a row in application code.

---

# 46. Missing Profile Behavior

Under the TASK-005 invariant, an authenticated Auth user should have one profile row.

If the row is unexpectedly missing:

- do not fabricate another user's profile;
- do not use an elevated admin client to repair it;
- do not expose raw PostgREST errors;
- return/render a stable safe failure;
- treat it as an invariant/operational defect to investigate.

Do not silently create rows from arbitrary client requests as a fallback.

---

# 47. Profile Update Server Action

Create a Server Action / Server Function such as:

```text
updateCurrentProfile
```

It must:

1. parse untrusted payload;
2. server-validate/normalize display name;
3. verify current identity;
4. obtain user ID from verified claims;
5. update `profiles` filtered by that ID;
6. rely on RLS as defense in depth;
7. return stable typed result;
8. never expose raw database errors;
9. revalidate affected account/profile route(s) after success.

---

# 48. Update Action State

Use a stable typed result compatible with the established TASK-004 style.

Conceptually:

```ts
type ProfileActionState =
  | { status: "idle" }
  | { status: "success"; message?: string }
  | {
      status: "error";
      message: string;
      fieldErrors?: {
        displayName?: string[];
      };
    };
```

Exact shape may vary while preserving:

- deterministic UI behavior;
- no raw SDK error objects;
- no sensitive data.

---

# 49. Profile Update Validation

Use existing Zod.

Do not install another validation library.

Validate on the server even if the HTML input has `maxlength`.

---

# 50. Profile Update Payload

The profile mutation payload contains only profile-editable data.

Target:

```text
displayName
```

Do not accept:

```text
id
email
createdAt
updatedAt
role
providerId
familyId
```

---

# 51. Display Name Input Rules

Server validation must:

- accept string input;
- trim surrounding whitespace;
- map blank to `null`;
- reject values longer than 80 characters;
- reject control-character input;
- preserve Unicode;
- preserve case;
- preserve normal interior spaces.

---

# 52. Database Error Policy

Database/provider errors become stable user-safe messages.

Examples:

```text
We couldn't load your profile.
We couldn't save your profile. Please try again.
```

Do not return:

- SQLSTATE details;
- PostgREST internal messages;
- policy names;
- table permissions;
- stack traces;
- raw error JSON.

---

# 53. Logging Rules

Do not log:

- full profile payloads by default;
- profile values as debugging output;
- auth tokens/cookies;
- database connection details;
- raw Supabase/PostgREST errors containing potentially sensitive context.

TASK-004's `logging.serverFunctions = false` must remain.

---

# 54. `/account/profile` Page

Create:

```text
/account/profile
```

This is a protected account settings page.

It must independently load verified identity/profile data server-side.

Do not make it a public route.

---

# 55. Profile Page Content

Minimal required UI:

- page heading such as `Profile`;
- read-only account email display, if verified email is available;
- optional `Display name` input;
- save button;
- success/error state;
- navigation back to `/account`.

No avatar, provider fields, role chooser, or onboarding wizard.

---

# 56. Read-Only Email Display

If email is displayed:

- source it from verified Auth identity;
- do not read it from `profiles`;
- do not include a writable email field;
- do not implement email-change behavior.

The UI should make clear that this task edits only profile display name.

---

# 57. `/account` Integration

The existing protected `/account` page may be enhanced minimally to:

- show display name if present;
- retain authenticated email display;
- link to `/account/profile`.

Do not turn `/account` into a dashboard for future business modules.

---

# 58. Display Name Fallback

If `display_name` is null, UI may use a neutral fallback such as:

```text
Your account
```

or the already-verified email for account context.

Do not write the fallback value into the database automatically.

---

# 59. Proxy Matcher

Ensure TASK-004 Proxy UX covers protected nested account routes such as:

```text
/account/profile
```

If the current matcher already uses `/account/:path*`, preserve it.

If it matches only `/account`, extend deliberately and add tests.

Proxy remains UX/session-refresh infrastructure, not the sole authorization boundary.

---

# 60. Protected Page Defense in Depth

`/account/profile` must independently verify identity server-side.

Do not assume:

```text
Proxy allowed request
⇒ user is authorized
```

The data query must still run with current-user RLS.

---

# 61. Safe Return Path

Signed-out access to:

```text
/account/profile
```

should redirect through the existing safe-auth redirect mechanism with an internal `next` target.

Do not create a new redirect validator.

Reuse the Reviewer-hardened TASK-004 helper.

---

# 62. No Public Profile Endpoint

Do not create:

```text
/users/:id
/profile/:id
/profiles/:id
/api/profiles/:id
```

for public or cross-user access.

TASK-005 has no user directory.

---

# 63. No Client Global Profile Store

Do not introduce Redux, Zustand, Context, React Query, SWR, or another global store solely for one account profile.

Use normal Server Component loading plus the focused edit form.

---

# 64. Pending Save UX

Prevent duplicate profile submissions while save is pending.

Keep the implementation simple and consistent with existing Auth form patterns.

Do not add a spinner library.

---

# 65. Accessibility

Profile form must include:

- visible `Display name` label;
- associated input ID;
- accessible error text;
- clear save button state;
- keyboard operation;
- sensible focus behavior.

Do not use placeholder-only labeling.

---

# 66. Account/Profile Copy

Avoid language implying public visibility.

Prefer:

```text
Display name
How Elumi360 can address you in the app.
```

Avoid:

```text
Public name
Provider name
Business name
Parent name
```

until later product tasks define those meanings.

---

# 67. No Profile Completion Gate

TASK-005 must not force users through profile completion before normal authenticated access.

Display name is optional.

Do not redirect every new user to an onboarding wizard.

---

# 68. Existing Auth Flows Must Remain Stable

TASK-004 behavior must remain green:

- sign-up;
- immediate local session;
- sign-in;
- sign-out;
- confirmation code path;
- protected account;
- safe redirects.

The profile trigger must not regress Auth sign-up.

---

# 69. Build Without `.env.local`

The repository must continue to build without local Supabase credentials.

Profile modules must not perform DB/Auth network operations at import/build time.

Required:

```bash
npm run build
```

PASS with `.env.local` absent.

---

# 70. No Import-Time Connectivity

Do not:

- query `profiles` on module import;
- create network-dependent global initialization;
- ping Supabase during build;
- generate profiles during static build.

All data access happens at request/action/runtime boundaries.

---

# 71. Unit Test Isolation

Default:

```bash
npm test
```

must remain network-free and container-free.

Mock Supabase/application boundaries in unit tests.

Local RLS integration is separate.

---

# 72. Validation Unit Tests

Meaningful display-name tests must include:

- normal ASCII name accepted;
- Unicode name accepted;
- Chinese/non-Latin input accepted;
- surrounding whitespace trimmed;
- blank input becomes null;
- 80-character boundary accepted;
- over-80 rejected;
- control characters rejected;
- client-supplied owner fields ignored/rejected by payload schema.

---

# 73. Profile Reader Unit Tests

Mock the verified identity helper and server Supabase client.

Verify:

- identity is resolved server-side;
- query filters by verified subject;
- no arbitrary user ID accepted;
- success maps typed profile data;
- missing/error result becomes stable safe behavior;
- no raw provider error leaks.

---

# 74. Profile Update Action Unit Tests

Verify:

1. invalid input fails before DB update;
2. verified identity determines UUID;
3. update targets only that UUID;
4. payload contains only normalized display name;
5. blank becomes null;
6. provider failure maps to generic safe state;
7. success returns stable state;
8. success revalidates relevant route(s);
9. no raw DB error object is returned.

---

# 75. Profile UI Tests

Use RTL for focused behavior.

Test:

- current display name is rendered in form;
- save button behavior;
- field error display;
- success state;
- email is read-only/non-editable where rendered;
- no role/provider/family controls exist.

Do not snapshot entire pages.

---

# 76. Proxy Tests

If matcher/route logic changes for nested account routes, test:

```text
/account/profile
```

signed-out behavior and refreshed-cookie preservation using the existing Proxy test strategy.

Do not weaken TASK-004 coverage.

---

# 77. Migration Validation

On a local runtime:

```bash
npm run supabase:start
npm run supabase:status
npm run db:reset
npm run db:lint
npm run db:types
```

All must complete successfully.

`db:reset` must apply the profile migration from a clean state.

---

# 78. Local Profile RLS Integration Script

Add a separate local-only profile security integration command.

Recommended script name:

```text
test:profiles:rls
```

The implementation may use a Node script or isolated test runner.

It must:

- use only the local Supabase URL + publishable key;
- never use service-role/secret key;
- never print credentials;
- create test users through public `auth.signUp`;
- rely on local email confirmation being disabled;
- keep all credentials ephemeral;
- require local Supabase already running;
- remain separate from `npm test`.

A small script may safely read the existing ignored `.env.local` for only:

```text
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
```

It must never print the key or rewrite the file.

---

# 79. Two-User RLS Scenario

The local profile RLS integration must create two unique users:

```text
User A
User B
```

through normal public sign-up.

Verify profile trigger creation for both.

Then verify:

- User A can read A;
- User B can read B;
- A cannot read B;
- B cannot read A.

Do not use an admin client to set up the users.

---

# 80. RLS Update Isolation Scenario

Verify:

- A can update A's `display_name`;
- B can update B's `display_name`;
- A cannot update B;
- B cannot update A.

Cross-user attempts must not mutate target data.

---

# 81. Grant Boundary Integration Scenario

Verify using publishable/user clients:

- anonymous profile SELECT is denied/unavailable;
- authenticated direct INSERT is denied;
- authenticated DELETE is denied;
- authenticated attempt to update immutable columns such as `created_at` is denied;
- authenticated update of allowed own `display_name` succeeds.

Interpret exact PostgREST error shape according to installed versions; assert behavior, not fragile message text.

---

# 82. Trigger Integration Scenario

Fresh public sign-up must prove:

```text
auth.users row created
→ profile trigger runs
→ exactly one profiles row exists
```

The integration must detect a missing or duplicate profile.

Do not insert the profile manually in the test.

---

# 83. Profile Browser E2E

Add a separate local Supabase-backed profile browser workflow.

Recommended:

```text
e2e-profiles/
playwright.profiles.config.ts
npm run test:e2e:profiles
```

Do not make default credential-free E2E depend on Supabase.

---

# 84. Profile Browser E2E Scenarios

At minimum:

## Scenario 1 — protected profile route

Signed-out:

```text
/account/profile
```

redirects to sign-in with a safe internal return path.

## Scenario 2 — profile auto-exists

Create a fresh user through normal sign-up and navigate to profile.

The page loads without a manual profile-create call.

## Scenario 3 — update

Set display name to a deterministic fake multilingual value, e.g.:

```text
Elumi Test 用户
```

Save.

Verify success and persisted value after reload.

## Scenario 4 — clear

Clear display name and save.

Verify the optional field returns to the intended blank/null UI state.

Do not use real personal names/emails.

---

# 85. Navigation Synchronization in E2E

Retain the lesson from TASK-004:

When an E2E test clicks a Next.js client-side navigation link, explicitly wait for the intended destination URL and/or a destination-unique heading before interacting with same-labeled fields.

Do not add arbitrary sleeps.

Do not reintroduce brittle diagnostic workarounds.

---

# 86. E2E User Strategy

Use unique ephemeral test emails.

Do not:

- seed `auth.users`;
- hardcode reusable real accounts;
- use admin APIs;
- use service-role cleanup.

Cleanup is local DB reset.

---

# 87. Local Test Cleanup

After local Auth/Profile integration:

```bash
npm run db:reset
npm run supabase:stop
```

Do not write admin cleanup infrastructure solely for tests.

Never run these destructive commands against a linked remote project.

---

# 88. Existing Auth E2E Preservation

Required:

```bash
npm run test:e2e:auth
```

must still pass after the profile trigger/migration exists.

This is a critical trigger-regression gate.

---

# 89. Existing Default E2E Preservation

Required:

```bash
npm run test:e2e
```

must remain credential-free and pass without requiring the local Supabase stack.

Do not merge profile integration into the default E2E configuration.

---

# 90. CI Strategy

Preserve the existing default CI job and its credential-free behavior.

TASK-005 must not add hosted Supabase credentials or elevated keys.

Because TASK-005 is the first real application schema/RLS task, Developer should evaluate whether the current CI can safely add a **separate local-database validation job** using the pinned Supabase CLI and ephemeral local containers.

However:

- do not destabilize the default CI job;
- do not add remote/hosted Supabase access;
- do not expose local secret/service-role values in logs;
- do not build a large CI orchestration framework solely for this task.

If a clean separate local DB job can be implemented and validated in the available environment, it is preferred.

If the Developer environment cannot validate that CI job reliably, keep local RLS integration as a mandatory host gate and report CI DB automation as deferred rather than committing speculative CI YAML.

Independent Reviewer decides whether any CI change is production-safe.

---

# 91. No Hosted Supabase Mutation

TASK-005 must not run:

```text
supabase login
supabase link
supabase db push
remote db reset
remote migrations
hosted SQL mutation
hosted Auth mutation
```

Use local project only.

---

# 92. No Elevated Key

Search repository for accidental introduction of:

```text
SUPABASE_SECRET_KEY
SUPABASE_SERVICE_ROLE_KEY
service_role
sb_secret_
```

Documentation may mention them as forbidden concepts.

No app/integration path needs one.

---

# 93. Environment Policy

Do not add new required environment variables for Profiles.

Continue using TASK-003 public Supabase config.

No profile-specific secrets.

---

# 94. Documentation

Create:

```text
docs/PROFILES.md
```

Document:

- purpose and boundary;
- schema;
- why email is not duplicated;
- profile creation trigger;
- backfill;
- RLS;
- grants;
- editable field;
- route;
- local migration workflow;
- generated types;
- RLS integration workflow;
- browser E2E;
- cleanup;
- strict out-of-scope features.

No real credentials.

---

# 95. README Update

Add a concise Profiles/local DB validation section.

Do not duplicate the entire profile design.

Link to:

```text
docs/PROFILES.md
```

Commands must match actual `package.json`.

---

# 96. AGENTS.md Update

Add durable agent rules:

1. `profiles.id` is the Auth user UUID.
2. Do not duplicate Auth email into profiles.
3. Do not accept profile owner UUID from client mutation payloads.
4. Profiles are private owner-only in TASK-005.
5. No role/account-type/provider/parent column belongs in Profiles.
6. Every schema change requires migration + regenerated DB types.
7. New exposed tables require explicit grants + RLS review.
8. Never rely on RLS as the only layer when least-privilege grants can narrow operations.
9. Trigger helper functions must be privilege-reviewed.
10. No service-role/admin client for normal profile CRUD.
11. Do not seed `auth.users`.
12. Local RLS integration uses public user flows and public key only.
13. Do not start the next task.

---

# 97. Package Scripts

Preserve existing scripts.

Add only clearly useful profile validation scripts, e.g.:

```text
test:profiles:rls
test:e2e:profiles
```

Do not overload:

```text
npm test
npm run test:e2e
npm run build
```

with automatic Supabase startup.

Container lifecycle remains explicit.

---

# 98. Build/Quality Gates

Repository-local validation must include:

```bash
npm run format:check
npm run lint
npm run typecheck
npm test
npm run build
```

All PASS.

Then run default E2E according to existing workflow.

Build again after E2E if the existing task process requires it.

---

# 99. Local Supabase Host Validation

On an environment with access to the authoritative local runtime:

```bash
npm run supabase:start
npm run supabase:status
npm run db:reset
npm run db:lint
npm run db:types
```

Then run:

```bash
npm run test:profiles:rls
```

Start the app E2E server and run:

```bash
npm run test:e2e:auth
npm run test:e2e:profiles
```

Also preserve:

```bash
npm run test:e2e
```

After validation:

```bash
npm run db:reset
npm run supabase:stop
```

Do not print local secret key.

---

# 100. Windows Authoritative Host Notes

The authoritative development host uses:

- Windows;
- Podman/WSL;
- reduced local Supabase stack.

Known constraints from earlier tasks remain:

- do not recommend Docker Desktop/OS upgrade as a workaround;
- do not reconfigure working WSL/Podman networking without evidence;
- use uppercase `C:\Elumi360` for Vitest because of the previously confirmed drive-letter casing issue;
- do not interpret Watchpack root-scan warnings as a database/auth defect without evidence;
- do not expose local secret values.

If Agent sandbox cannot access host Podman, report:

```text
REPOSITORY-VERIFIED
HOST-VERIFIED
UNVERIFIED
```

separately.

---

# 101. Acceptance Criteria

## AC-001 — TASK-004 baseline preserved

Authentication foundation remains intact and `task-004-complete` is the starting tag.

## AC-002 — Real profile migration exists

A descriptive committed migration creates the Profiles foundation.

## AC-003 — Canonical table

Exactly one core account profile table `public.profiles` is introduced.

## AC-004 — UUID primary key

`profiles.id` is UUID, non-null, and primary key.

## AC-005 — Auth FK

`profiles.id` references the primary key of `auth.users`.

## AC-006 — Delete cascade

Auth user deletion cascades to the profile row at the DB relationship level.

## AC-007 — No duplicate email

No email column exists in `profiles`.

## AC-008 — Display-name-only profile field

`display_name` is the only user-editable application profile field added.

## AC-009 — Display name nullable

`display_name` supports a null/unset state.

## AC-010 — Display name length

Non-null display name is DB/app constrained to at most 80 characters.

## AC-011 — Display name normalized

Leading/trailing whitespace is not persisted.

## AC-012 — Control characters rejected

Display-name control characters are rejected by application and/or DB invariant as specified.

## AC-013 — Unicode preserved

Valid Unicode/non-Latin display names are supported.

## AC-014 — Created timestamp

`created_at` is non-null and DB-generated.

## AC-015 — Updated timestamp

`updated_at` is non-null and DB-generated/maintained.

## AC-016 — Updated-at trigger

Profile updates change `updated_at` without client timestamp authority.

## AC-017 — New-user profile trigger

Fresh Auth user creation automatically creates one profile row.

## AC-018 — Trigger no metadata dependency

Profile trigger does not copy role/name/email from Auth metadata.

## AC-019 — Safe definer function

Any security-definer trigger helper uses controlled `search_path` and schema-qualified references.

## AC-020 — Trigger function execution restricted

Internal trigger helper is not intentionally callable by anon/authenticated roles.

## AC-021 — Existing users backfilled

Migration idempotently creates profiles for existing Auth users.

## AC-022 — Backfill no metadata copy

Backfill uses Auth user ID only.

## AC-023 — RLS enabled

`public.profiles` has RLS explicitly enabled.

## AC-024 — Anon grants revoked

Anonymous role has no profile CRUD access.

## AC-025 — Authenticated select grant

Authenticated role has only required profile SELECT access.

## AC-026 — Column-level update grant

Authenticated role can update `display_name` but not immutable owner/timestamp columns.

## AC-027 — No authenticated insert grant

Normal authenticated users cannot insert profile rows directly.

## AC-028 — No authenticated delete grant

Normal authenticated users cannot delete profile rows directly.

## AC-029 — Owner SELECT policy

Authenticated user can select only their own profile.

## AC-030 — Owner UPDATE USING policy

Authenticated user can update only their own existing profile row.

## AC-031 — Owner UPDATE WITH CHECK

Update policy preserves owner identity in the resulting row.

## AC-032 — Policy targets authenticated role

Owner policies explicitly target authenticated users.

## AC-033 — Optimized auth UID predicate

RLS uses a current fixed-UID predicate equivalent to `(select auth.uid())`.

## AC-034 — No redundant RLS index

No unnecessary duplicate index is added for primary-key owner lookup.

## AC-035 — No role/RBAC schema

No role, account type, permission, parent, provider, or membership schema is introduced.

## AC-036 — Generated DB types

`database.types.ts` is regenerated from local schema and contains `profiles`.

## AC-037 — No manual generated-type editing

Generated type changes match the migration and are not fabricated.

## AC-038 — Profiles module

Profile application logic has a focused modular-monolith boundary.

## AC-039 — Server-only current-profile reader

A current-profile server helper exists and is server-only.

## AC-040 — Verified identity reused

Profile server logic derives identity from TASK-004 verified claims, not `getSession()` trust.

## AC-041 — No client owner ID

Profile edit payload/action accepts no client-selected owner UUID.

## AC-042 — Explicit ID query filter

Current-profile query filters by verified user ID in addition to RLS.

## AC-043 — Stable missing-profile behavior

Missing/invariant failures do not expose raw DB errors or cross-user data.

## AC-044 — Profile update Server Action

A server mutation updates current user's profile.

## AC-045 — Server-side validation

Display name is normalized/validated server-side before persistence.

## AC-046 — Blank-to-null

Blank display name is persisted as null.

## AC-047 — Safe update result

Profile action returns stable typed success/error state with no raw SDK object.

## AC-048 — Route revalidation

Successful update refreshes affected account/profile UI state.

## AC-049 — Profile page

Protected `/account/profile` exists.

## AC-050 — Independent protection

`/account/profile` independently verifies server identity.

## AC-051 — Read-only email

If email is shown, it comes from Auth identity and is not profile-editable.

## AC-052 — No email-change scope

TASK-005 does not implement email change.

## AC-053 — Account integration

`/account` minimally links to or summarizes Profile without becoming a business dashboard.

## AC-054 — Nested Proxy UX

Signed-out `/account/profile` receives coherent protected-route redirect behavior.

## AC-055 — Existing safe redirect helper reused

Nested account return paths use the hardened TASK-004 redirect logic.

## AC-056 — No public profile route

No cross-user/public profile endpoint or directory is created.

## AC-057 — No global profile store

No unnecessary global client state library/context is introduced.

## AC-058 — Accessible profile form

Profile form uses visible labels, accessible errors, and pending state.

## AC-059 — No profile completion gate

Display name remains optional and no onboarding blockade is added.

## AC-060 — Validation unit coverage

Profile validation has meaningful edge-case coverage.

## AC-061 — Server reader unit coverage

Current-profile reader has meaningful mocked boundary tests.

## AC-062 — Update action unit coverage

Profile update action has meaningful authorization/validation/error tests.

## AC-063 — UI unit coverage

Profile form/page behavior has focused RTL coverage.

## AC-064 — Unit tests network-free

Default `npm test` does not require local Supabase.

## AC-065 — Local migration reset

`npm run db:reset` applies profile schema from clean local state.

## AC-066 — DB lint

`npm run db:lint` passes with no blocking error.

## AC-067 — Local RLS integration workflow

A separate `test:profiles:rls`-style local integration exists.

## AC-068 — Trigger integration

Local public sign-up proves automatic profile creation.

## AC-069 — Two-user read isolation

Local integration proves users cannot read each other's profiles.

## AC-070 — Two-user write isolation

Local integration proves users cannot update each other's profiles.

## AC-071 — Anonymous denial

Local integration verifies anonymous profile access is denied.

## AC-072 — Insert/delete denial

Local integration verifies normal authenticated insert/delete are denied.

## AC-073 — Immutable-column denial

Local integration verifies clients cannot update owner/timestamp columns outside granted shape.

## AC-074 — Profile E2E workflow

Separate Supabase-backed profile Playwright config/script exists.

## AC-075 — Profile E2E protected route

Profile E2E verifies signed-out `/account/profile` protection.

## AC-076 — Profile E2E edit persistence

Profile E2E verifies display-name update persists after reload.

## AC-077 — Profile E2E null/clear

Profile E2E verifies optional display name can be cleared.

## AC-078 — Auth E2E preserved

Existing `npm run test:e2e:auth` remains green after trigger introduction.

## AC-079 — Default E2E preserved

Existing credential-free `npm run test:e2e` remains green.

## AC-080 — Build without local env

Production build passes without `.env.local`.

## AC-081 — Quality gates

Format, lint, typecheck, unit tests, and build pass.

## AC-082 — Seed safety

No fake Auth users or orphan profile rows are seeded.

## AC-083 — Documentation

`docs/PROFILES.md`, README, and AGENTS accurately match implementation.

## AC-084 — No elevated key

No service-role/secret/admin client is introduced.

## AC-085 — No hosted mutation

No hosted Supabase project is linked/pushed/reset/mutated.

## AC-086 — No next-task leakage

No parent/provider/family/role/business schema or feature from the next task is implemented.

---

# 102. Definition of Done

TASK-005 is DONE only when:

1. AC-001 through AC-086 pass;
2. profile migration applies from clean local database;
3. `public.profiles` is owner-private;
4. fresh Auth sign-up automatically creates exactly one profile;
5. existing Auth users are backfilled;
6. display-name update works;
7. cross-user read is blocked;
8. cross-user write is blocked;
9. anonymous access is blocked;
10. direct insert/delete by normal authenticated user is blocked;
11. immutable columns cannot be client-written;
12. generated database types are refreshed and committed;
13. `npm test` remains network-free;
14. local RLS integration passes;
15. local profile E2E passes;
16. TASK-004 Auth E2E passes after the trigger exists;
17. default E2E remains green;
18. format/lint/typecheck/unit/build are green;
19. build without `.env.local` is green;
20. no secret/service-role key appears in Git diff;
21. no hosted Supabase project was mutated;
22. no roles/provider/parent/family model was added;
23. Developer reports no unresolved blocker;
24. Independent Reviewer returns `APPROVE`;
25. task is committed and tagged only after Reviewer approval;
26. next task has not started.

If the Developer Agent cannot access the authoritative Windows Podman/WSL runtime, it must clearly separate:

```text
REPOSITORY-VERIFIED
HOST-VERIFIED
UNVERIFIED
```

results.

Host evidence supplied by the user may satisfy runtime-only criteria during independent review when the Agent sandbox genuinely cannot access host Podman.

---

# 103. Developer Agent Prompt

You are the Developer Agent for **Elumi360 TASK-005 — Profiles Foundation**.

Repository root:

```text
C:\Elumi360
```

Canonical specification:

```text
C:\Elumi360\specs\phase-00\TASK-005.md
```

Starting dependency is complete:

```text
TASK-004 Authentication Foundation
commit: d1607b2
tag: task-004-complete
Reviewer: APPROVE
```

Do NOT start the next Master Task Index task.

## Before changing code

Run:

```bash
git rev-parse --show-toplevel
git status --short
git log -1 --oneline
git tag --points-at HEAD
```

Expected repository root:

```text
C:/Elumi360
```

Expected starting worktree:

```text
clean
```

Expected HEAD includes:

```text
d1607b2 feat: establish authentication foundation
task-004-complete
```

If the repository is not at the approved TASK-004 baseline, STOP and report the discrepancy before implementing TASK-005.

Read the entire TASK-005 specification before changing code.

Also inspect:

```text
docs/SUPABASE.md
docs/AUTHENTICATION.md
src/lib/supabase/
src/modules/auth/
proxy.ts
supabase/config.toml
supabase/migrations/
supabase/seed.sql
src/types/database.types.ts
package.json
.github/workflows/
```

## Implement only TASK-005

Core schema:

```text
public.profiles
```

Required conceptual columns:

```text
id uuid PK/FK auth.users(id) on delete cascade
display_name text nullable
created_at timestamptz not null default now()
updated_at timestamptz not null default now()
```

Do not add other profile/business columns.

## Migration

Create a descriptive CLI migration.

Implement:

- profiles table;
- display-name DB invariant;
- timestamps;
- DB-maintained updated_at;
- existing-user backfill;
- new-auth-user profile trigger;
- safe trigger-function privileges;
- explicit grants;
- RLS;
- owner-only SELECT;
- owner-only UPDATE;
- no normal INSERT/DELETE.

The new-user trigger must insert only the Auth UUID.

Do not copy Auth email or metadata.

Any `SECURITY DEFINER` function must use safe `search_path` and schema-qualified objects.

Revoke direct execution of internal trigger helper functions from public/anon/authenticated.

## Grants / RLS

Target effective client permissions:

```text
anon:
  none

authenticated:
  SELECT own row through RLS
  UPDATE own display_name through RLS
  no INSERT
  no DELETE
  no update of id/created_at/updated_at
```

Use policies scoped `TO authenticated`.

Use an owner condition equivalent to:

```sql
(select auth.uid()) = id
```

Do not create role/provider/family policies.

## Types

After successful local migration/reset:

```bash
npm run db:types
```

Commit generated `src/types/database.types.ts`.

Never hand-edit it.

## Application module

Create a focused Profiles module.

Implement:

- server-only current profile read;
- current profile update Server Action;
- Zod validation;
- typed safe action state;
- minimal profile edit component;
- focused tests.

Reuse TASK-004 verified identity helper.

Never accept user ID from the client profile mutation payload.

Query the profile with an explicit verified-ID filter.

## UI

Create protected:

```text
/account/profile
```

Required:

- Profile heading;
- optional Display name field;
- save behavior;
- stable success/error state;
- read-only verified Auth email if useful;
- account navigation.

Minimally update `/account` to expose profile navigation/summary.

No onboarding wizard.

No public profile.

No role/provider/family controls.

## Proxy

Confirm `/account/profile` receives correct nested protected-route UX.

Do not rely on Proxy as sole authorization.

Preserve refreshed cookie behavior.

## Local RLS integration

Create a separate local-only test command such as:

```text
npm run test:profiles:rls
```

It must use only local URL + publishable key.

No admin/secret key.

Create two users through public Auth sign-up.

Verify:

- trigger creates each profile;
- A reads A;
- B reads B;
- A cannot read B;
- B cannot read A;
- A updates A;
- B updates B;
- cross-user updates fail/do not mutate;
- anon access denied;
- authenticated insert denied;
- authenticated delete denied;
- immutable-column update denied.

Do not print passwords or API keys.

Do not automatically create an admin cleanup client.

## Browser E2E

Create a separate Supabase-backed Profiles Playwright workflow.

Suggested:

```text
npm run test:e2e:profiles
```

Validate:

- signed-out `/account/profile` protection;
- public signup creates profile;
- profile page loads;
- display name update;
- reload persistence;
- clearing optional display name.

Use explicit client-navigation synchronization when moving between pages.

Do not add sleeps.

## Tests

Default unit tests must remain network-free.

Add meaningful:

- validation tests;
- profile reader tests;
- profile action tests;
- UI tests;
- Proxy nested-route tests if matcher changes.

Preserve all existing Auth tests.

## Documentation

Create:

```text
docs/PROFILES.md
```

Update:

```text
README.md
AGENTS.md
```

Document exact commands and security boundaries.

## Strict scope boundaries

Do NOT implement:

```text
roles
RBAC
parent records
provider records
family records
students
organizations
staff memberships
provider onboarding
parent onboarding
public profile
profile directory
avatar/storage
phone/address
locale/timezone preferences
email change
password reset
OAuth
billing
programs/classes
CRM
```

Do not place future fields into profiles as placeholders.

## Security

Never add:

```text
SUPABASE_SECRET_KEY
SUPABASE_SERVICE_ROLE_KEY
service-role client
admin Auth client
```

Do not log:

```text
passwords
publishable key values
cookies
tokens
profile payload values
raw provider errors
```

Continue TASK-004:

```text
logging.serverFunctions = false
```

## Local migration validation

On an environment with local runtime access:

```bash
npm run supabase:start
npm run supabase:status
npm run db:reset
npm run db:lint
npm run db:types
npm run test:profiles:rls
```

Then run application E2E server and:

```bash
npm run test:e2e:auth
npm run test:e2e:profiles
npm run test:e2e
```

After local integration:

```bash
npm run db:reset
npm run supabase:stop
```

Never run these against a linked remote project.

## Repository gates

Run:

```bash
npm run format:check
npm run lint
npm run typecheck
npm test
npm run build
```

All must PASS.

Run existing default E2E exactly according to the approved workflow.

If the Developer sandbox cannot access Windows Podman/WSL:

- do not install/reconfigure container runtimes;
- do not fabricate local DB/RLS PASS;
- do not delete valid migration/type files merely because runtime is unavailable;
- report local runtime gates as HOST-VERIFIED REQUIRED.

## Completion report

Return:

```text
# TASK-005 Developer Completion Report

## Status
PASS / BLOCKED

## A. Repository baseline
...

## B. Files created
...

## C. Files modified
...

## D. Dependencies
...

## E. Migration
...

## F. Profiles schema
...

## G. Profile creation trigger
...

## H. Backfill
...

## I. Grants
...

## J. RLS
...

## K. Generated Database types
...

## L. Profile domain architecture
...

## M. Current-profile read path
...

## N. Update action
...

## O. Profile UI
...

## P. Proxy/nested route behavior
...

## Q. Unit tests
...

## R. Local RLS integration
...

## S. Auth E2E regression
...

## T. Profile E2E
...

## U. Default E2E
...

## V. Quality gates
format: ...
lint: ...
typecheck: ...
unit: ...
build: ...

## W. Security review
...

## X. Documentation
...

## Y. CI impact
...

## Z. Acceptance Criteria
AC-001 — PASS/FAIL/HOST-VERIFIED
...
AC-086 — PASS/FAIL/HOST-VERIFIED

## Known issues/blockers
...

Next task was not started.
```

Do not commit/tag before independent Reviewer approval.

---

# 104. Independent Reviewer Focus

The Independent Reviewer performs a **read-only first pass**.

Reviewer must read:

```text
C:\Elumi360\specs\phase-00\TASK-005.md
```

before reviewing code.

Classify findings:

```text
CRITICAL
HIGH
MEDIUM
LOW
```

Do not implement fixes during first review.

Reviewer must specifically inspect:

## Schema

- only `public.profiles` introduced as the account profile table;
- exact columns;
- Auth PK/FK integrity;
- cascade;
- no duplicate email;
- no role/provider/family columns;
- display-name constraints;
- timestamp integrity.

## Trigger

- safe new-user trigger;
- no metadata copying;
- backfill;
- security-definer search path;
- direct function execution revoked;
- no sign-up regression.

## Grants

- anon has no profile privileges;
- authenticated privileges are minimal;
- UPDATE is column-limited;
- no normal INSERT/DELETE.

## RLS

- enabled;
- policies `TO authenticated`;
- SELECT owner-only;
- UPDATE owner-only;
- both USING and WITH CHECK;
- no role/business logic;
- no accidental public profile visibility.

## Application authorization

- identity from verified TASK-004 claims;
- no client user ID;
- explicit ID filter;
- no `getSession()` authorization trust;
- no service-role client;
- no raw DB error leak.

## UI

- `/account/profile` protected;
- email read-only if displayed;
- display name optional;
- no public profile semantics;
- no onboarding gate.

## Generated types

- generated from actual local DB;
- `profiles` present;
- no manual fabrication.

## Tests

- unit tests network-free;
- local RLS integration genuinely tests two users;
- no admin test client;
- anon denied;
- cross-user read/write denied;
- insert/delete/immutable-column denial tested;
- profile E2E updates persist;
- Auth E2E remains green;
- default E2E remains green.

## Migration safety

- local reset/lint/types genuinely executed or host evidence supplied;
- no remote commands;
- no real secrets;
- no fake Auth seed.

## Scope

No:

```text
roles
RBAC
parents
providers
families
students
organizations
business identity
billing
programs
CRM
```

## Acceptance criteria

Report:

```text
AC-001 — PASS/FAIL/HOST-VERIFIED
...
AC-086 — PASS/FAIL/HOST-VERIFIED
```

Final verdict must be exactly one of:

```text
APPROVE
```

or:

```text
CHANGES REQUIRED
```

If APPROVE, explicitly state TASK-005 is ready to commit/tag.

If CHANGES REQUIRED, list exact blocking findings with file/location, affected AC, impact, and recommended fix.

---

# 105. Expected Outcome

At the end of TASK-005:

```text
Anonymous visitor
    │
    └── no Profiles Data API access

Authenticated user
    │
    ▼
verified JWT identity
    │
    ▼
public.profiles
    │
    ├── id = auth user UUID
    ├── display_name = optional private account label
    ├── created_at
    └── updated_at

RLS
    ├── user may SELECT own row
    ├── user may UPDATE own display_name
    ├── user may not SELECT another user's row
    ├── user may not UPDATE another user's row
    ├── user may not INSERT rows
    └── user may not DELETE rows

Auth user created
    │
    ▼
DB trigger
    │
    ▼
one profile row automatically created
```

The repository is then ready for the next Master Task Index task to build a higher-level identity/business model **without changing the meaning of Auth identity or the private account profile**.

---

# Appendix A — Canonical Profile Schema Intent

This appendix is conceptual. Developer must author valid migration SQL compatible with the installed Supabase/Postgres version rather than blindly copy text.

```sql
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
```

Add a normalized display-name constraint consistent with:

```text
NULL
or
1..80 characters,
already trimmed,
no control characters
```

Enable RLS.

Revoke broad anon/authenticated table privileges.

Grant authenticated SELECT and only `UPDATE(display_name)`.

Create owner-only SELECT/UPDATE policies.

Create safe internal trigger helpers.

Backfill existing Auth IDs.

---

# Appendix B — Security Checklist

Before review, answer YES to all:

- [ ] Profile ID is Auth user UUID.
- [ ] No email duplicated into profiles.
- [ ] No role/account-type column.
- [ ] No provider/parent/family column.
- [ ] No public profile policy.
- [ ] RLS enabled.
- [ ] Anon has no profile CRUD grant.
- [ ] Authenticated user has no INSERT grant.
- [ ] Authenticated user has no DELETE grant.
- [ ] Authenticated update is limited to display name.
- [ ] Owner SELECT policy targets authenticated.
- [ ] Owner UPDATE USING targets authenticated.
- [ ] Owner UPDATE WITH CHECK preserves ownership.
- [ ] `auth.uid()` predicate uses current safe form.
- [ ] New-user trigger copies only ID.
- [ ] Trigger security-definer uses controlled search path.
- [ ] Internal trigger functions are not broadly RPC-executable.
- [ ] Existing Auth users are backfilled.
- [ ] `updated_at` is DB-maintained.
- [ ] Client cannot edit timestamps.
- [ ] Client mutation contains no user ID.
- [ ] Server identity uses verified claims.
- [ ] No `getSession()` authorization trust.
- [ ] Query explicitly filters by verified user ID.
- [ ] No service-role/admin client.
- [ ] No secret key.
- [ ] No raw DB errors rendered.
- [ ] No profile values unnecessarily logged.
- [ ] Generated DB types are real generated output.
- [ ] No fake Auth user seed.
- [ ] Two-user RLS integration passes.
- [ ] Auth E2E passes after trigger.
- [ ] Profile E2E passes.
- [ ] Default E2E passes.
- [ ] No hosted Supabase mutation.
- [ ] Next task has not started.

---

# Appendix C — Local Validation Sequence

From uppercase:

```text
C:\Elumi360
```

Repository/static gates:

```bat
npm run format:check
npm run lint
npm run typecheck
npm test
npm run build
```

Local Supabase:

```bat
npm run supabase:start
npm run supabase:status
npm run db:reset
npm run db:lint
npm run db:types
npm run test:profiles:rls
```

Application E2E server:

```bat
npm run dev:e2e
```

Separate terminal:

```bat
npm run test:e2e:auth
npm run test:e2e:profiles
npm run test:e2e
```

Cleanup:

```bat
npm run db:reset
npm run supabase:stop
```

Final review:

```bat
git status --short
git diff --check
```

Do not expose or paste the local secret key.

---

# Appendix D — Reviewer Report Template

```text
# TASK-005 Independent Review

## Findings

### CRITICAL
...

### HIGH
...

### MEDIUM
...

### LOW
...

## Schema
...

## Trigger/backfill
...

## Grants/RLS
...

## Application authorization
...

## UI
...

## Generated types
...

## Tests
...

## Runtime evidence
...

## Security
...

## Scope containment
...

## Acceptance Criteria

AC-001 — PASS/FAIL/HOST-VERIFIED
...
AC-086 — PASS/FAIL/HOST-VERIFIED

## Final verdict

APPROVE

or

CHANGES REQUIRED
```

---

# Appendix E — Commit / Tag Gate

Do not commit TASK-005 merely because Developer says PASS.

Required sequence:

```text
Developer implementation
    ↓
repository gates
    ↓
authoritative host DB/RLS/Auth/Profile E2E
    ↓
Independent Reviewer read-only review
    ↓
fix findings if any
    ↓
Independent Reviewer re-review
    ↓
APPROVE
    ↓
commit
    ↓
tag
```

Suggested commit message after APPROVE:

```text
feat: establish profiles foundation
```

Suggested tag:

```text
task-005-complete
```

Before committing:

```bat
git status --short
git diff --check
```

After commit/tag:

```bat
git status --short
git log -1 --oneline
git tag --points-at HEAD
```

Working tree must be clean before the next task begins.
