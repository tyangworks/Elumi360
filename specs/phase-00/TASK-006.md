# Elumi360 — TASK-006 Role Framework

**Task ID:** TASK-006  
**Phase:** Phase 00 — Engineering Foundation  
**Status:** READY FOR DEVELOPMENT  
**Canonical specification:** `C:\Elumi360\specs\phase-00\TASK-006.md`  
**Repository root:** `C:\Elumi360`  
**Depends on:** TASK-005 — Profiles Foundation  
**Expected dependency state:** `4854e36` / `task-005-complete` / Reviewer `APPROVE`  
**Reference date:** 2026-08-19

---

# 1. Objective

Establish Elumi360's first **platform-global authorization role framework** on top of the Authentication and Profiles foundations completed in TASK-004 and TASK-005.

TASK-006 must make the platform capable of securely answering:

> Does the currently authenticated Elumi360 profile possess a specified platform-global authorization role?

TASK-006 owns only **platform-level roles whose meaning applies across Elumi360 as a platform**.

The initial and only platform role introduced by this task is:

```text
admin
```

TASK-006 does **not** model business/domain identities or memberships as global roles.

In particular, concepts such as parent identity, provider identity, family membership, provider ownership/staff relationships, organization membership, and other resource-scoped relationships belong to their future owning domains.

An authenticated user may legitimately have:

```text
zero platform roles
```

There is no default `member` role.

---

# 2. Architectural Position

The approved foundation sequence is:

```text
TASK-001
Repository Foundation

        ↓

TASK-002
Environment Configuration

        ↓

TASK-003
Supabase Foundation

        ↓

TASK-004
Authentication Foundation

        ↓

TASK-005
Profiles Foundation

        ↓

TASK-006
Platform-Global Role Framework
```

TASK-006 extends the existing identity model:

```text
auth.users
    │
    │ same UUID
    ▼
public.profiles
    │
    ▼
public.platform_role_assignments
```

The three layers have different meanings:

```text
Auth user
    = authenticated identity

Profile
    = application account identity

Platform role assignment
    = platform-global authorization classification
```

They must not be collapsed into one another.

---

# 3. Dependencies

## 3.1 TASK-001 — Repository Foundation

TASK-006 preserves:

- repository structure;
- CI;
- formatting/lint/typecheck/build gates;
- existing application architecture;
- established testing conventions.

No unrelated dependency modernization belongs to TASK-006.

---

## 3.2 TASK-002 — Environment Configuration

TASK-006 preserves:

- typed environment access;
- Zod-based environment validation;
- server-only secret boundaries;
- existing public/private environment variable conventions.

TASK-006 introduces no new secret requirement.

In particular, it must not introduce an application-level Supabase service-role or secret-key configuration.

---

## 3.3 TASK-003 — Supabase Foundation

TASK-006 uses the existing:

- Supabase/PostgreSQL architecture;
- Supabase SSR clients;
- migration workflow;
- local reduced Supabase runtime;
- generated database types.

No ORM or competing persistence abstraction is introduced.

---

## 3.4 TASK-004 — Authentication Foundation

TASK-004 established the trusted application-server identity boundary:

```text
auth.getClaims()
```

TASK-006 must preserve that decision.

The following are not trusted authorization identity sources:

```text
getSession()
client-provided user ID
form-provided user ID
query parameters
browser state
raw cookies
unverified JWT decoding
Auth metadata supplied by the user
```

Authentication proves identity.

It does not by itself grant a platform role.

---

## 3.5 TASK-005 — Profiles Foundation

TASK-005 established:

```text
auth.users.id
        =
public.profiles.id
```

TASK-006 attaches platform-role assignments to:

```text
public.profiles(id)
```

No second application user identifier is introduced.

`public.profiles` remains an account-level profile table.

TASK-006 must not add role/account-type columns to it.

---

# 4. Architectural Baseline

Preserve the approved Elumi360 baseline:

- Modular Monolith;
- Next.js App Router;
- React;
- strict TypeScript;
- Tailwind CSS;
- shadcn/ui;
- Vitest;
- React Testing Library;
- Playwright;
- GitHub Actions;
- Supabase/PostgreSQL;
- Supabase SSR;
- cookie-backed authentication;
- trusted server identity through `auth.getClaims()`;
- private `public.profiles`;
- migration-first database changes;
- generated database types;
- RLS;
- least-privilege database grants;
- no application service-role/admin client.

TASK-006 extends this architecture rather than replacing it.

---

# 5. Core Domain Distinction

TASK-006 makes a binding distinction between:

## Platform-global authorization role

A classification that applies at the Elumi360 platform level.

TASK-006 introduces exactly one:

```text
admin
```

## Domain identity or membership

A relationship whose meaning depends on a future business domain or resource.

Examples include the future concepts of:

- parent identity;
- provider identity;
- family membership;
- provider ownership;
- provider staff membership;
- organization membership.

These are **not platform roles**.

They must eventually be modeled by the domain that owns the relationship, using appropriate tables, foreign keys, membership state, resource scope, RLS, and authorization rules.

TASK-006 must not flatten those future relationships into `public.platform_role`.

---

# 6. Binding Decisions

## D-001 — TASK-006 models platform-global roles only

`public.platform_role` represents only platform-global authorization roles.

It must not become a dumping ground for business identities, account types, onboarding choices, or domain memberships.

---

## D-002 — Initial platform role is `admin`

The enum created by TASK-006 contains:

```text
admin
```

and no other platform-role value.

TASK-006 does not create a default member/user role.

---

## D-003 — Zero platform roles is valid

A normal authenticated user may have no rows in:

```text
public.platform_role_assignments
```

This is a valid account state.

Authentication must never implicitly grant `admin` or any other platform role.

---

## D-004 — Roles are additive

The assignment model is many-to-many in structure.

A profile may eventually possess multiple platform-global roles if future approved tasks add additional enum values.

TASK-006 does not assume exactly one role per profile.

---

## D-005 — Platform-role expansion requires a migration

Future additions to:

```text
public.platform_role
```

must be explicit database schema changes represented by migrations.

A future Agent must not add enum values merely because a new business domain needs an identity or membership concept.

---

## D-006 — Database assignments are authoritative

The source of truth is:

```text
public.platform_role_assignments
```

A user possesses a platform role only when the corresponding database assignment exists.

---

## D-007 — Do not put role state on `profiles`

Do not add fields such as:

```text
role
roles
account_type
user_type
is_admin
```

to:

```text
public.profiles
```

---

## D-008 — Auth metadata is not role authority

Do not use:

```text
user_metadata
raw_user_meta_data
app_metadata
```

as the authoritative application role source.

---

## D-009 — No custom JWT role architecture

TASK-006 must not introduce:

- custom JWT role claims;
- custom access-token claims;
- Auth Hooks for platform roles;
- JWT synchronization of database roles.

The database remains the authoritative role source.

A future performance or distributed-authorization task may reconsider caching only with an explicit consistency and revocation design.

---

## D-010 — No permission framework

TASK-006 answers only:

```text
Does the current user have platform role X?
```

It does not create:

```text
permissions
capabilities
role_permissions
permission groups
resource/action matrices
policy engines
```

---

## D-011 — No role hierarchy

There is no role inheritance or precedence model.

TASK-006 does not define semantics such as:

```text
role A inherits role B
```

Platform-role membership is exact.

---

## D-012 — No role-management workflow

TASK-006 creates no normal application workflow for assigning or revoking platform roles.

No:

- role-management UI;
- role-management API;
- role-management Server Action;
- role selector;
- self-promotion flow;
- admin-user-management screen.

Role assignment provisioning belongs to a future explicitly scoped task.

---

## D-013 — `admin` does not bypass TASK-006 table security

Possessing the application-level:

```text
admin
```

role does not automatically grant database mutation rights on:

```text
public.platform_role_assignments
```

Within TASK-006, an `admin` user is still represented to PostgreSQL through the normal authenticated Supabase database role and remains subject to the same grants/RLS.

No admin role-assignment mutation path exists yet.

---

## D-014 — No application service-role client

Do not introduce:

```text
SUPABASE_SERVICE_ROLE_KEY
SUPABASE_SECRET_KEY
createAdminClient()
supabaseAdmin
service-role application modules
```

No elevated credential may be exposed through `NEXT_PUBLIC_*`.

---

## D-015 — Proxy is not authorization

`proxy.ts` may continue to perform its existing authentication/session responsibilities.

It is not the authoritative platform-role authorization boundary.

Server code and database policy must enforce authorization independently.

---

## D-016 — Verified server identity remains `auth.getClaims()`

Server-side role helpers must establish the authenticated identity through the TASK-004 trusted mechanism.

Do not trust identity supplied by the browser.

---

## D-017 — No browser authorization authority

Client-side state may eventually be used for display/UX purposes, but must not become the security boundary.

TASK-006 does not create an authoritative:

```text
RoleContext
global role store
localStorage role state
client authorization middleware
```

---

## D-018 — Future domain authorization remains future work

TASK-006 must not introduce business-table RLS policies for domains that do not yet exist.

---

# 7. Explicit Out-of-Scope

TASK-006 must not implement or create schemas for:

- parent identity;
- provider identity;
- families;
- family membership;
- children;
- provider ownership;
- provider staff;
- locations;
- organizations;
- organization membership;
- programs;
- classes;
- sessions;
- occurrences;
- inventory;
- trials;
- attendance;
- enrollments;
- renewals;
- CRM;
- leads;
- registrations;
- orders;
- payments;
- billing;
- subscriptions;
- reviews;
- messaging;
- notifications;
- provider onboarding;
- family onboarding;
- organization onboarding;
- admin dashboard;
- admin user-management UI;
- role-assignment UI;
- permission/capability models;
- role hierarchy;
- ABAC;
- generic policy engines.

Do not create placeholder tables or columns for later domains.

---

# 8. Database Migration

TASK-006 requires a migration containing:

1. `public.platform_role`;
2. `public.platform_role_assignments`;
3. constraints and foreign keys;
4. explicit RLS enablement;
5. explicit grants;
6. owner-read RLS policy;
7. `public.has_platform_role(public.platform_role)`;
8. explicit function execute grants.

Canonical flow:

```text
migration
→ local db reset
→ db lint
→ regenerate database types
→ typecheck/tests
→ review migration + generated types together
```

Do not manually edit:

```text
src/types/database.types.ts
```

---

# 9. Platform Role Enum

Create:

```sql
public.platform_role
```

as a PostgreSQL enum.

TASK-006 initial values:

```text
admin
```

No additional enum values belong in this task.

A clean database reset after TASK-006 must therefore expose `admin` as the only platform-role value.

---

# 10. `public.platform_role_assignments`

Create:

```text
public.platform_role_assignments
```

with exactly the TASK-006 role-assignment data model:

```text
profile_id  uuid                  not null
role        public.platform_role  not null
created_at  timestamptz           not null default now()
```

Primary key:

```text
(profile_id, role)
```

---

# 11. Profile Foreign Key

`profile_id` references:

```text
public.profiles(id)
```

with:

```text
ON DELETE CASCADE
```

The intended lifecycle is:

```text
auth.users
    ↓
public.profiles
    ↓
public.platform_role_assignments
```

TASK-006 does not introduce account deletion UI.

---

# 12. Composite Primary Key

The assignment identity is:

```text
(profile_id, role)
```

Do not add a surrogate:

```text
id
```

column.

The primary key prevents duplicate assignment of the same platform role to the same profile.

---

# 13. No Speculative Assignment Metadata

Do not add columns such as:

```text
updated_at
assigned_by
granted_by
scope_id
organization_id
provider_id
metadata
```

TASK-006 does not yet own role-provisioning or role-audit architecture.

---

# 14. Index Discipline

The composite primary key supports the core lookup:

```text
current profile + platform role
```

Do not add speculative secondary indexes for hypothetical future administration workflows unless an actual TASK-006 query requires one and the Developer can justify it.

---

# 15. Row Level Security

Explicitly enable RLS on:

```text
public.platform_role_assignments
```

Do not rely on dashboard defaults.

---

# 16. Database Grants

The intended effective privileges are:

## `anon`

```text
SELECT: no
INSERT: no
UPDATE: no
DELETE: no
```

## `authenticated`

```text
SELECT: yes
INSERT: no
UPDATE: no
DELETE: no
```

The migration must explicitly revoke unintended privileges and grant only the required authenticated `SELECT`.

RLS and grants are independent security layers.

Both must be correct.

---

# 17. Authenticated Owner SELECT Policy

Create a SELECT policy targeting:

```text
authenticated
```

with ownership semantics equivalent to:

```sql
(select auth.uid()) = profile_id
```

A normal authenticated user may read only their own platform-role assignments.

They may not enumerate assignments belonging to another profile.

---

# 18. No Write Policies

TASK-006 must create no normal authenticated:

```text
INSERT policy
UPDATE policy
DELETE policy
```

for:

```text
public.platform_role_assignments
```

Write denial must be enforced both by:

- missing write grants;
- absence of permissive write RLS policies.

---

# 19. Database Role Predicate

Create:

```text
public.has_platform_role(
  p_role public.platform_role
) returns boolean
```

This function represents the database-level current-user platform-role predicate.

Its only question is:

> Does the current authenticated database user possess this platform role?

---

# 20. `has_platform_role` Required Semantics

The function must:

- accept exactly one role argument;
- accept no user ID;
- accept no profile ID;
- derive current identity from `auth.uid()`;
- query `public.platform_role_assignments`;
- return only a boolean;
- expose no role-assignment rows;
- be `STABLE` where appropriate;
- fail closed;
- use `SECURITY INVOKER`;
- have explicit `EXECUTE` grants.

Conceptual logic:

```sql
select exists (
  select 1
  from public.platform_role_assignments
  where profile_id = auth.uid()
    and role = p_role
);
```

Exact implementation should use schema-qualified references and repository PostgreSQL conventions.

---

# 21. SECURITY INVOKER Is Binding for TASK-006

TASK-006 prefers and requires:

```text
SECURITY INVOKER
```

for:

```text
public.has_platform_role(...)
```

because authenticated users already possess RLS-limited SELECT access to their own role-assignment rows.

The function therefore operates under the caller's normal privileges and RLS restrictions.

TASK-006 must not introduce a `SECURITY DEFINER` implementation merely to bypass this model.

---

# 22. Future SECURITY DEFINER Boundary

If a future business-resource RLS task genuinely requires a privileged helper to avoid RLS recursion or another demonstrated database-policy limitation, that future task must:

1. explicitly own the requirement;
2. introduce a helper in a private/non-exposed schema;
3. perform a separate privilege-escalation review;
4. use tightly controlled `search_path`;
5. expose only the minimum required result;
6. define explicit execute privileges;
7. include dedicated security tests.

TASK-006 does not create that helper.

---

# 23. Function Execute Grants

PostgreSQL function execution defaults must not be relied upon.

Explicitly restrict execution of:

```text
public.has_platform_role(public.platform_role)
```

Target:

```text
PUBLIC:
  no EXECUTE

anon:
  no EXECUTE

authenticated:
  EXECUTE
```

The exact migration should revoke broad/default access before granting `authenticated`.

---

# 24. Function Failure Behavior

Expected security behavior:

```text
authenticated + assigned role
    → true

authenticated + unassigned role
    → false

authenticated + zero assignments
    → false

missing auth.uid()
    → false at predicate semantics

database error
    → never interpreted as authorization

invalid enum input
    → rejected, never interpreted as authorization
```

Server application code must treat role lookup uncertainty as denial/error, never success.

---

# 25. No Initial Assignments

TASK-006 creates the `admin` role enum value.

It does **not** assign that role to any production user.

After a clean migration/reset, it is valid for:

```text
public.platform_role_assignments
```

to be empty.

Do not auto-promote:

- the first registered user;
- an environment-configured email;
- a seed user;
- a developer account.

Admin provisioning requires a separately owned workflow.

---

# 26. Seed Policy

Do not add production platform-role assignments to:

```text
supabase/seed.sql
```

Do not add real users, emails, passwords, or personal data.

Deterministic temporary role assignments required for local tests must remain test-fixture data only.

---

# 27. Generated Database Types

After migration application, regenerate:

```text
src/types/database.types.ts
```

using the repository's canonical database-type command.

Generated types must reflect the real schema, including:

```text
public.platform_role
public.platform_role_assignments
public.has_platform_role
```

Expected generated concepts include the equivalent of:

```text
Database["public"]["Enums"]["platform_role"]
Database["public"]["Tables"]["platform_role_assignments"]
Database["public"]["Functions"]["has_platform_role"]
```

Do not manually add or repair those definitions.

Migration and generated type changes must be reviewed together.

---

# 28. Application Module Boundary

Platform authorization belongs under:

```text
src/modules/authorization/
```

rather than a generic application-wide `roles` domain.

Preferred conceptual organization:

```text
src/modules/authorization/
  platform-role.ts
  server/
    get-current-platform-roles.ts
    has-current-platform-role.ts
    require-current-platform-role.ts
```

Exact filenames may follow repository conventions, but the module boundary must remain:

```text
authorization
```

This avoids implying that all future business/domain authorization is equivalent to global role membership.

---

# 29. Platform Role Type

Application code should derive its platform-role type from the generated database enum where practical.

Conceptually:

```ts
type PlatformRole = Database["public"]["Enums"]["platform_role"];
```

Do not create an unrelated broad string role type.

---

# 30. Runtime Platform Role Validation

Where role values can cross an untyped/runtime boundary, validate that the value is one of the supported `public.platform_role` values.

For TASK-006 the valid runtime value is:

```text
admin
```

Unknown strings must be rejected.

Do not silently normalize or reinterpret unknown values.

---

# 31. Current Platform Roles Reader

Provide a server-only primitive conceptually equivalent to:

```ts
getCurrentPlatformRoles();
```

Required behavior:

1. use the existing request-scoped Supabase server client;
2. verify authentication through the TASK-004 `auth.getClaims()` trust boundary;
3. derive the current Auth UUID server-side;
4. use the TASK-005 invariant that profile ID equals Auth user ID;
5. query `public.platform_role_assignments`;
6. explicitly filter by the verified current profile UUID;
7. return typed platform-role values;
8. return an empty list for an authenticated zero-role user;
9. fail safely on database errors.

Do not accept a target profile/user ID.

Do not fetch all assignment rows and rely solely on RLS filtering.

RLS is defense-in-depth, not a substitute for appropriately scoped queries.

---

# 32. Current Platform Role Check

Provide a server-only primitive conceptually equivalent to:

```ts
hasCurrentPlatformRole(role);
```

Required behavior:

1. validate the requested platform role;
2. verify identity with `auth.getClaims()`;
3. check exact role membership;
4. return `true` only for an actual assignment;
5. return `false` for a valid but unassigned role;
6. fail closed on database errors;
7. accept no target user/profile identity.

The implementation should use the database predicate:

```text
public.has_platform_role(...)
```

for the exact boolean check unless an existing repository abstraction requires an equivalent implementation without weakening the architecture.

---

# 33. Current Platform Role Guard

Provide a server-only primitive conceptually equivalent to:

```ts
requireCurrentPlatformRole(role);
```

Semantics:

```text
not authenticated
    → authentication failure

authenticated + role absent
    → authorization denied

authenticated + role present
    → continue

role lookup failure
    → deny/fail safely
```

Authentication failure and authorization denial must remain distinguishable.

Exact error-class names may follow existing application conventions.

---

# 34. Server Trust Boundary

Application authorization must never trust:

```text
profile_id supplied by client
user_id supplied by client
email supplied by client
client role array
browser state
raw getSession() result as identity proof
unverified JWT decoding
```

Server role helpers establish identity through:

```text
auth.getClaims()
```

---

# 35. No Platform Role Mutation Functions

TASK-006 must not expose application helpers such as:

```text
assign platform role
remove platform role
set platform roles
promote user
demote user
```

No normal runtime mutation boundary belongs to this task.

---

# 36. Pages and Routes

TASK-006 introduces no user-facing page.

Do not create role-related routes such as:

```text
/admin
/account/roles
/settings/roles
```

Existing routes may receive only minimal internal refactoring required to preserve compilation or shared authorization infrastructure.

No admin UI is implemented.

---

# 37. Server Actions

TASK-006 introduces no platform-role mutation Server Action.

There is no:

```text
assignRoleAction
removeRoleAction
setAdminAction
```

or equivalent.

---

# 38. HTTP APIs / Route Handlers

TASK-006 introduces no role-management REST/API route.

Do not create:

```text
/api/roles
/api/admin/users
/api/users/.../roles
```

The database boolean predicate is an authorization primitive, not a role-management API.

---

# 39. Authorization Model

The application-server flow is:

```text
request
   │
   ▼
Supabase SSR session
   │
   ▼
auth.getClaims()
   │
   ▼
verified Auth user UUID
   │
   ▼
public.profiles.id
   │
   ▼
platform_role_assignments
   │
   ▼
exact platform-role decision
```

The database-side predicate is:

```text
authenticated DB request
   │
   ▼
auth.uid()
   │
   ▼
RLS-limited platform_role_assignments
   │
   ▼
has_platform_role(...)
   │
   ▼
boolean
```

---

# 40. Default-Deny Principle

Authorization must fail closed.

Examples:

```text
unrecognized role input
    → validation failure

authenticated user with no role assignment
    → false / forbidden

database query error
    → authorization not granted

missing authenticated identity
    → unauthenticated

ambiguous state
    → authorization not granted
```

No exception path may convert uncertainty into `admin` authorization.

---

# 41. Error Handling

Do not expose raw:

- PostgreSQL errors;
- PostgREST internals;
- SQL;
- access tokens;
- refresh tokens;
- JWT payloads;
- cookies;
- secrets.

Application-level categories may distinguish:

```text
unauthenticated
forbidden
invalid platform role
authorization lookup failure
```

Exact names should follow repository conventions.

---

# 42. Logging

Do not log:

- passwords;
- access tokens;
- refresh tokens;
- session cookies;
- local Supabase secrets;
- JWTs.

Do not unnecessarily log individual users' platform-role assignments.

Any authorization-denial logging must remain non-sensitive.

TASK-006 adds no external logging vendor.

---

# 43. Unit Test Requirements

The default unit suite must remain network-free.

Tests must mock Supabase/database boundaries.

Minimum meaningful coverage:

## Platform-role validation

- `admin` accepted;
- unknown value rejected;
- empty input rejected where runtime validation applies.

## Current-role reader

- trusted claims mechanism is used;
- verified profile UUID is used in the database filter;
- authenticated zero-role user returns empty list;
- assigned role is mapped correctly;
- database error fails safely;
- no client target-user identity is required.

## Role check

- assignment present → `true`;
- assignment absent → `false`;
- invalid role value rejected;
- RPC/database failure never returns authorized.

## Role guard

- authenticated + assigned role → success;
- authenticated + unassigned role → forbidden;
- unauthenticated → authentication failure;
- database error → no authorization.

Tests must not require running Supabase containers.

---

# 44. Local Authorization/RLS Integration Test

Add a dedicated local Supabase integration workflow.

Preferred script name:

```text
npm run test:authorization:rls
```

It must use the authoritative local Supabase runtime.

Application-facing test clients must use the normal local:

```text
Supabase URL
+
publishable/anon key
```

with authenticated user sessions as appropriate.

Do not introduce an application service-role client for test setup.

---

# 45. Local Test Users

Integration tests may create temporary local Auth users using the normal public Auth flow.

Requirements:

- local Supabase only;
- deterministic fake addresses are acceptable;
- no real personal data;
- no committed passwords;
- no password logging;
- no hosted database mutation.

A database reset remains the cleanup mechanism.

---

# 46. Local Platform-Role Fixtures

Positive authorization testing requires at least one deterministic local platform-role assignment.

Because normal authenticated users are intentionally forbidden from creating assignments, fixture setup may write directly through the **local database test/owner layer**.

This fixture mechanism must:

- operate only against local Supabase;
- not use an application service-role client;
- not introduce a production mutation API;
- not weaken production grants;
- not weaken RLS;
- not modify hosted Supabase;
- not become application runtime code.

Use existing local Supabase/PostgreSQL tooling where possible.

---

# 47. Required Local Integration Assertions

The authorization/RLS integration suite must prove the following behavior.

## Anonymous access

- anonymous user cannot SELECT platform-role assignments;
- anonymous user cannot execute `has_platform_role`.

## Authenticated owner reads

Given user A has a local `admin` assignment:

- user A can SELECT their own assignment;
- user A sees only their own assignment data.

## Cross-user isolation

Given user A has `admin` and user B does not:

- user B cannot read user A's assignment;
- user B's own assignment query returns no user-A data.

## No self-service mutation

Normal authenticated users, including a user who already possesses `admin`, cannot:

- INSERT an assignment;
- UPDATE an assignment;
- DELETE an assignment.

## Predicate behavior

- assigned authenticated user calling `has_platform_role('admin')` → `true`;
- unassigned authenticated user calling the predicate → `false`;
- zero-role user → `false`.

## Data integrity

Using local database fixture/owner access:

- duplicate `(profile_id, role)` assignment is rejected;
- assignment to a nonexistent profile is rejected;
- deleting a profile removes its role assignments through the FK cascade.

## Initial-role behavior

The migrated enum contains `admin` and no additional TASK-006 platform role.

## Registration behavior

A newly created normal authenticated account receives no platform-role assignment automatically.

---

# 48. TASK-004 Authentication Regression

Existing authentication behavior must remain green.

Validate using the repository's canonical Auth E2E workflow, expected to include:

```text
npm run test:e2e:auth
```

Preserve:

- sign-up;
- sign-in;
- sign-out;
- session/cookie handling;
- protected account behavior;
- trusted claims architecture.

---

# 49. TASK-005 Profiles Regression

Existing Profiles behavior must remain green.

Validate the repository's canonical equivalents of:

```text
npm run test:profiles:rls
npm run test:e2e:profiles
```

Preserve:

- profile creation lifecycle;
- owner-private profile reads;
- profile updates already owned by TASK-005;
- cross-user isolation;
- profile/Auth UUID invariant.

---

# 50. Default Browser E2E Regression

The existing credential-free/default browser suite must remain green:

```text
npm run test:e2e
```

TASK-006 must not make public/static browser tests dependent on an unnecessary Supabase runtime.

---

# 51. No Role-Specific Browser Page E2E

TASK-006 adds no role-specific UI.

Therefore no new browser page should be invented solely to create a Playwright test.

Platform-role behavior is validated through:

- network-free unit tests;
- local database/RLS integration;
- existing Auth regression;
- existing Profiles regression.

---

# 52. Static Quality Gates

From:

```text
C:\Elumi360
```

run the repository's canonical equivalents of:

```text
npm run format:check
npm run lint
npm run typecheck
npm test
npm run build
```

All must pass before review, subject to the evidence rules below.

After host/E2E validation, run the production build again.

---

# 53. Database Validation

On authoritative local Supabase:

```text
npm run db:reset
npm run db:lint
npm run db:types
```

or the exact canonical repository script names.

Confirm:

- enum migration applies;
- assignment table applies;
- FK/PK constraints apply;
- RLS applies;
- grants apply;
- function applies;
- generated types match the actual database.

Review migration and generated DB types together.

---

# 54. Authoritative Host Validation

Authoritative runtime:

```text
Windows
+
Podman Desktop
+
WSL2 Ubuntu
+
local reduced Supabase
```

Do not recommend Docker Desktop.

Do not reconfigure working Podman/WSL networking without evidence of an actual defect.

Known Watchpack/Turbopack `C:\` system-file scanning warnings are not automatically application failures.

A canonical validation sequence is:

```text
start local Supabase

db reset
db lint
db type generation

static/unit gates

test:authorization:rls
test:profiles:rls

start application using existing repo workflow

test:e2e:auth
test:e2e:profiles
test:e2e

stop application

production build

final clean db reset if required by repository practice

stop local Supabase
```

Use actual repository script names where already established.

---

# 55. Validation Evidence Classification

All implementation/review reports must distinguish:

```text
REPOSITORY-VERIFIED
HOST-VERIFIED
UNVERIFIED
```

## REPOSITORY-VERIFIED

Can be established through repository inspection or sandbox-executable static/unit checks.

## HOST-VERIFIED

Requires evidence from the authoritative Windows/Podman/local-Supabase host.

## UNVERIFIED

Runtime criterion could not be executed in the Agent/Reviewer environment and no authoritative host evidence has been supplied.

Never fabricate:

- command output;
- test counts;
- PASS;
- host validation.

User-supplied authoritative host evidence may satisfy runtime-only criteria.

---

# 56. Security Checklist

Developer and Reviewer must confirm:

- [ ] `public.platform_role` models platform-global roles only.
- [ ] `admin` is the only TASK-006 platform-role value.
- [ ] Normal users may have zero platform roles.
- [ ] No default member role exists.
- [ ] `public.profiles` has no role/account-type field added.
- [ ] Platform-role assignments are database authoritative.
- [ ] Auth metadata is not authoritative for roles.
- [ ] No custom JWT role claims were added.
- [ ] No Auth Hook was added for role synchronization.
- [ ] No permission/capability framework was introduced.
- [ ] No role hierarchy was introduced.
- [ ] No parent/provider/family/org membership concept was modeled as a platform role.
- [ ] RLS is explicitly enabled on `platform_role_assignments`.
- [ ] Anonymous users have no assignment-table access.
- [ ] Authenticated users have SELECT only.
- [ ] Authenticated users can SELECT only their own assignments.
- [ ] Authenticated users cannot INSERT assignments.
- [ ] Authenticated users cannot UPDATE assignments.
- [ ] Authenticated users cannot DELETE assignments.
- [ ] Possessing application `admin` does not bypass assignment-table security.
- [ ] `has_platform_role` uses current `auth.uid()`.
- [ ] `has_platform_role` accepts no target user/profile ID.
- [ ] `has_platform_role` returns only boolean.
- [ ] `has_platform_role` is `SECURITY INVOKER`.
- [ ] Function execute grants are explicit.
- [ ] Anonymous function execution is denied.
- [ ] Authorization fails closed.
- [ ] Server identity remains based on `auth.getClaims()`.
- [ ] Client-supplied identity is not trusted.
- [ ] Proxy is not the sole authorization boundary.
- [ ] No role-management UI exists.
- [ ] No role-management API exists.
- [ ] No role-management Server Action exists.
- [ ] No application service-role/admin client exists.
- [ ] No elevated key is exposed through `NEXT_PUBLIC_*`.
- [ ] No secrets/tokens/passwords are logged.
- [ ] No real `.env` file is committed.
- [ ] Hosted Supabase is not mutated.
- [ ] Generated DB types came from the schema-generation workflow.
- [ ] TASK-007 work has not started.

---

# 57. Documentation

Create or update:

```text
docs/AUTHORIZATION.md
```

It must explain:

- Auth identity vs Profile vs Platform Role;
- what “platform-global” means;
- why domain memberships are not global roles;
- `public.platform_role`;
- initial `admin` value;
- zero-role accounts;
- `public.platform_role_assignments`;
- database source-of-truth rule;
- grants;
- RLS;
- `has_platform_role`;
- why the function is `SECURITY INVOKER`;
- server-side authorization helpers;
- trusted `auth.getClaims()` identity;
- absence of role-management UI/API;
- absence of custom JWT role claims;
- absence of service-role application client;
- how future platform-role enum additions must use migrations;
- future SECURITY DEFINER/private-schema boundary if genuinely needed.

Update `README.md` or `AGENTS.md` only where necessary to preserve project-level guardrails.

Do not mark TASK-006 complete in `PROJECT_STATE` before Reviewer approval and closure.

---

# 58. AGENTS / Agent Guardrails

Preserve or add rules equivalent to:

1. Platform roles are platform-global authorization classifications only.
2. Domain memberships must be modeled by their owning business domain.
3. Never put provider/parent/family/organization membership into `public.platform_role`.
4. Never trust client-provided identity for authorization.
5. `auth.getClaims()` remains the application-server identity trust boundary.
6. Platform-role assignments live in the database.
7. Do not use Auth metadata as role authority.
8. Do not introduce custom JWT role claims without a future approved architecture task.
9. Normal authenticated clients must not mutate platform-role assignments.
10. No service-role/admin application client unless a future task explicitly owns it.
11. Never expose elevated Supabase credentials through `NEXT_PUBLIC_*`.
12. Every schema change must be represented by a migration.
13. Regenerate database types after schema changes.
14. Do not manually edit generated database types.
15. Review grants independently from RLS.
16. Do not implement permissions/capabilities unless a task explicitly owns them.
17. Do not mutate hosted Supabase without explicit authorization.
18. Do not start the next task before the current Reviewer gate and closure.

---

# 59. Acceptance Criteria

Acceptance Criteria are grouped by binding behavior rather than by an arbitrary target count.

## Architecture

**AC-ARCH-01**  
TASK-006 remains a platform-global Role Framework and preserves the approved TASK-001 through TASK-005 architecture.

**AC-ARCH-02**  
Platform-global authorization roles are kept distinct from parent/provider/family/organization and other domain-scoped identity/membership models.

**AC-ARCH-03**  
No role/account-type field is added to `public.profiles`.

**AC-ARCH-04**  
Database assignments are the authoritative platform-role source.

**AC-ARCH-05**  
No Auth metadata, custom JWT claim, or Auth Hook becomes a platform-role authority.

**AC-ARCH-06**  
No permission/capability system or role hierarchy is introduced.

**AC-ARCH-07**  
No application service-role/admin Supabase client is introduced.

---

## Database Model

**AC-DB-01**  
A PostgreSQL enum named:

```text
public.platform_role
```

exists.

**AC-DB-02**  
The TASK-006 enum contains `admin` and no additional platform-role value.

**AC-DB-03**  
A table named:

```text
public.platform_role_assignments
```

exists with:

```text
profile_id
role
created_at
```

and no speculative TASK-006 assignment columns.

**AC-DB-04**  
`profile_id` references `public.profiles(id)` with `ON DELETE CASCADE`.

**AC-DB-05**  
`role` uses `public.platform_role`.

**AC-DB-06**  
`created_at` is database-generated and non-null.

**AC-DB-07**  
The primary key is:

```text
(profile_id, role)
```

and duplicate assignments are impossible.

**AC-DB-08**  
No production user receives an automatic platform-role assignment.

**AC-DB-09**  
A newly authenticated normal user may legitimately have zero platform-role assignments.

---

## Grants and RLS

**AC-SEC-01**  
RLS is explicitly enabled on `public.platform_role_assignments`.

**AC-SEC-02**  
Anonymous users receive no assignment-table access.

**AC-SEC-03**  
Authenticated users receive only the required SELECT privilege.

**AC-SEC-04**  
Authenticated users may read only rows where the assignment `profile_id` equals the current `auth.uid()`.

**AC-SEC-05**  
Cross-user platform-role assignment reads are denied.

**AC-SEC-06**  
Authenticated users cannot INSERT, UPDATE, or DELETE assignments.

**AC-SEC-07**  
An authenticated user possessing `admin` remains unable to mutate platform-role assignments through normal client privileges.

---

## Database Predicate

**AC-FUNC-01**  
The database exposes:

```text
public.has_platform_role(
  p_role public.platform_role
) → boolean
```

**AC-FUNC-02**  
The function accepts no target user/profile identifier.

**AC-FUNC-03**  
The function derives identity using current `auth.uid()`.

**AC-FUNC-04**  
The function is `STABLE` where appropriate and uses `SECURITY INVOKER`.

**AC-FUNC-05**  
The function exposes only a boolean and no assignment rows.

**AC-FUNC-06**  
Broad/default function EXECUTE privileges are revoked and authenticated execution is explicitly granted.

**AC-FUNC-07**  
Anonymous execution is denied.

**AC-FUNC-08**  
Assigned `admin` returns `true`; unassigned `admin` returns `false`.

**AC-FUNC-09**  
Function/application failure conditions cannot grant authorization.

---

## Application Authorization Module

**AC-APP-01**  
Platform authorization code is placed under:

```text
src/modules/authorization/
```

or an equivalent existing authorization boundary, not a generic domain model that implies all authorization is global-role based.

**AC-APP-02**  
A server-only current-platform-role reader exists.

**AC-APP-03**  
A server-only exact platform-role check exists.

**AC-APP-04**  
A server-only platform-role guard exists.

**AC-APP-05**  
Server authorization verifies identity using `auth.getClaims()`.

**AC-APP-06**  
No authorization helper trusts a client-supplied target profile/user ID.

**AC-APP-07**  
Unauthenticated and forbidden states remain distinguishable.

**AC-APP-08**  
Unknown runtime platform-role values are rejected rather than silently normalized.

**AC-APP-09**  
No browser state becomes an authoritative role source.

**AC-APP-10**  
Proxy is not used as the sole platform-role authorization layer.

---

## Scope

**AC-SCOPE-01**  
No parent/provider/family/provider-staff/organization-membership schema is introduced.

**AC-SCOPE-02**  
No programs/sessions/inventory/CRM/registration/payment/billing or other future business domain is introduced.

**AC-SCOPE-03**  
No role-management UI is introduced.

**AC-SCOPE-04**  
No role-management Server Action is introduced.

**AC-SCOPE-05**  
No role-management HTTP API is introduced.

**AC-SCOPE-06**  
No TASK-007 implementation is started.

---

## Migration and Generated Types

**AC-TYPE-01**  
All TASK-006 database changes are represented by migrations.

**AC-TYPE-02**  
A clean local database reset succeeds.

**AC-TYPE-03**  
Database lint succeeds.

**AC-TYPE-04**  
Generated database types reflect `platform_role`, `platform_role_assignments`, and `has_platform_role`.

**AC-TYPE-05**  
Generated database types were regenerated rather than manually edited.

**AC-TYPE-06**  
Migration and generated type changes are reviewed together.

---

## Testing and Regression

**AC-TEST-01**  
Default unit tests remain network-free.

**AC-TEST-02**  
Platform-role validation, read, check, and guard behavior have meaningful unit coverage.

**AC-TEST-03**  
Local authorization/RLS integration proves anonymous denial.

**AC-TEST-04**  
Local authorization/RLS integration proves owner-read and cross-user isolation.

**AC-TEST-05**  
Local authorization/RLS integration proves authenticated write denial.

**AC-TEST-06**  
Local integration proves positive and negative `has_platform_role('admin')` behavior.

**AC-TEST-07**  
Local integration proves a newly created normal user receives zero platform roles.

**AC-TEST-08**  
Local integration proves duplicate-assignment and FK/cascade integrity.

**AC-TEST-09**  
TASK-004 Authentication regression remains green.

**AC-TEST-10**  
TASK-005 Profiles/RLS regression remains green.

**AC-TEST-11**  
TASK-005 Profiles E2E remains green.

**AC-TEST-12**  
Default browser E2E remains green.

**AC-TEST-13**  
Formatting, lint, typecheck, unit tests, and production build remain green.

---

## Documentation and Security

**AC-DOC-01**  
`docs/AUTHORIZATION.md` accurately describes the implemented platform-role architecture and future domain boundary.

**AC-DOC-02**  
No real secrets or elevated Supabase credentials appear in the Git diff.

**AC-DOC-03**  
No hosted Supabase database is mutated.

**AC-DOC-04**  
Reviewer completes the independent gate and returns `APPROVE` before commit/tag closure.

---

# 60. Definition of Done

TASK-006 is DONE only when all applicable Acceptance Criteria above are satisfied and the following are true:

1. the canonical migration applies from a clean local database;
2. `public.platform_role` contains the TASK-006 `admin` value;
3. `public.platform_role_assignments` matches the binding schema;
4. ordinary users may have zero platform roles;
5. no default role is assigned;
6. anonymous users cannot access assignment rows;
7. authenticated users can read only their own assignment rows;
8. authenticated users cannot mutate assignments;
9. an application `admin` still cannot mutate role assignments through normal client privileges;
10. `public.has_platform_role` uses `SECURITY INVOKER`;
11. the predicate uses current `auth.uid()` and accepts no target identity;
12. positive and negative role predicate behavior is proven against local Supabase;
13. application role authorization uses verified `auth.getClaims()` identity;
14. no role authority exists in Auth metadata or custom JWT claims;
15. no service-role/admin application client exists;
16. no permission framework or role hierarchy exists;
17. no domain membership has been collapsed into a platform role;
18. generated DB types have been regenerated;
19. unit tests remain network-free;
20. local authorization/RLS integration passes or is correctly marked `UNVERIFIED`;
21. TASK-004/TASK-005 regression gates pass or are supported by authoritative host evidence;
22. static gates/build pass;
23. no hosted Supabase mutation occurred;
24. documentation matches implementation;
25. Independent Reviewer returns `APPROVE`;
26. commit/tag occurs only after Reviewer approval;
27. TASK-007 has not started.

Runtime-only criteria must use:

```text
REPOSITORY-VERIFIED
HOST-VERIFIED
UNVERIFIED
```

rather than fabricated success claims.

---

# 61. Developer Agent Instructions

You are the Developer Agent for:

```text
Elumi360
TASK-006 — Role Framework
```

Repository:

```text
C:\Elumi360
```

Canonical specification:

```text
C:\Elumi360\specs\phase-00\TASK-006.md
```

Expected completed dependency:

```text
TASK-005
commit: 4854e36
tag: task-005-complete
Reviewer: APPROVE
```

---

# 62. Developer Preflight

Before implementation:

1. verify repository root is `C:\Elumi360`;
2. verify expected TASK-005 HEAD/tag state;
3. read this entire TASK-006 specification;
4. inspect TASK-004 Authentication implementation;
5. inspect TASK-005 Profiles implementation;
6. inspect existing migrations;
7. inspect current generated database types;
8. inspect existing Supabase test patterns;
9. inspect module/testing naming conventions;
10. verify worktree state.

The newly supplied:

```text
specs/phase-00/TASK-006.md
```

may legitimately be untracked before development.

Do not treat that file alone as an unexpected unrelated change.

Unexpected unrelated worktree modifications must stop implementation pending review.

---

# 63. Developer Binding Implementation Rules

Implement only TASK-006.

The implementation must use:

```text
public.platform_role
public.platform_role_assignments
public.has_platform_role
src/modules/authorization/
```

Do not substitute a different role-table architecture.

The initial platform role is:

```text
admin
```

Do not add another platform-role value.

Do not create a default role.

---

# 64. Developer Scope Prohibitions

Do not implement:

- parent/provider/family models;
- provider staff/ownership;
- organizations or memberships;
- program/session/inventory models;
- CRM;
- registrations;
- payments;
- permissions/capabilities;
- role hierarchy;
- role-management UI;
- role-management Server Actions;
- role-management API routes;
- custom JWT role claims;
- Auth Hooks for role synchronization;
- service-role/admin application client;
- TASK-007.

Do not modify hosted Supabase.

Do not commit or tag.

---

# 65. Developer Database Workflow

Follow:

```text
migration
→ db reset
→ db lint
→ regenerate DB types
→ application typecheck/tests
→ migration + generated-type review
```

Do not:

- edit production schema through Supabase Dashboard;
- manually edit generated DB types;
- put schema DDL into seed files;
- insert production admin assignments into seed.

---

# 66. Developer Function Requirements

The implemented database predicate must have the exact architectural contract:

```text
public.has_platform_role(
  p_role public.platform_role
) → boolean
```

Verify:

- `SECURITY INVOKER`;
- current `auth.uid()`;
- no target user/profile ID;
- boolean only;
- `STABLE` where appropriate;
- explicit EXECUTE revocation/grant;
- anonymous execution denied;
- no role-row exposure.

Do not replace it with a `SECURITY DEFINER` function.

If implementation evidence appears to require a definer helper, stop and report an architectural blocker rather than silently changing the approved design.

---

# 67. Developer Test Fixture Rules

Positive-role tests may create an `admin` assignment only through local test/database-owner fixture setup.

The fixture must not:

- become runtime application code;
- require an application service-role client;
- mutate hosted Supabase;
- weaken grants;
- weaken RLS;
- commit real credentials.

---

# 68. Developer Validation Reporting

Report each relevant validation as:

```text
REPOSITORY-VERIFIED
HOST-VERIFIED
UNVERIFIED
```

If the execution environment cannot reach authoritative Podman/Supabase:

- do not reconfigure the user's host;
- do not claim PASS;
- do not fabricate output;
- mark the runtime criterion `UNVERIFIED`.

Authoritative host evidence supplied later by the user may satisfy those criteria.

---

# 69. Developer Completion Report

Developer completion status must be exactly one of:

```text
READY FOR REVIEW
```

or:

```text
BLOCKED
```

Report:

## A. Starting state

- repository root;
- starting HEAD;
- expected tag;
- worktree state.

## B. Files created

List exact paths.

## C. Files modified

List exact paths.

## D. Migration

Describe:

- `public.platform_role`;
- enum values;
- `public.platform_role_assignments`;
- PK/FK;
- grants;
- RLS;
- policy;
- `public.has_platform_role`;
- function privileges.

## E. Application authorization module

Describe:

- generated role type usage;
- runtime validation;
- current-role reader;
- exact role check;
- guard;
- `auth.getClaims()` trust boundary.

## F. Security

Explicitly confirm:

- no default role;
- no domain membership encoded as platform role;
- no Auth metadata authority;
- no JWT/Auth Hook;
- no service-role application client;
- no client role mutation path.

## G. Generated database types

Provide regeneration evidence.

## H. Tests

Report:

- unit;
- `test:authorization:rls`;
- TASK-004 Auth regression;
- TASK-005 Profiles/RLS regression;
- TASK-005 Profiles E2E;
- default E2E;
- format;
- lint;
- typecheck;
- build;
- build after host/E2E where applicable.

## I. Evidence classification

Classify each runtime/static result correctly.

## J. Scope review

Explicitly confirm no future domain/task leakage.

## K. Acceptance Criteria

Report each AC as applicable:

```text
PASS
FAIL
HOST-VERIFIED
UNVERIFIED
```

## L. Blockers

List only genuine unresolved issues.

Developer must not:

- mark the task finally complete;
- commit;
- tag;
- update closure state as complete;
- start TASK-007.

---

# 70. Independent Reviewer Instructions

The Independent Reviewer performs a **read-only first pass**.

Reviewer must first read:

```text
C:\Elumi360\specs\phase-00\TASK-006.md
```

Reviewer must not:

- edit files;
- implement fixes;
- create migrations;
- alter tests;
- commit;
- tag;
- start TASK-007.

Severity levels:

```text
CRITICAL
HIGH
MEDIUM
LOW
```

Every finding must contain:

```text
Severity:
File/location:
Affected requirement/AC:
Issue:
Impact:
Recommended fix:
```

Do not fail the task for stylistic preference when behavior, security, and approved architecture materially comply.

Final verdict must be exactly one of:

```text
APPROVE
```

or:

```text
CHANGES REQUIRED
```

Only `APPROVE` permits closure.

---

# 71. Independent Reviewer Focus — Architecture

Confirm that TASK-006 implements platform-global roles only.

Specifically verify that no domain identity or membership has been encoded into:

```text
public.platform_role
```

The enum must contain the approved TASK-006 platform role:

```text
admin
```

and no additional TASK-006 value.

Any attempt to model later business-domain memberships as global platform roles is an architectural finding.

---

# 72. Independent Reviewer Focus — Profiles

Verify:

- `public.profiles` remains the TASK-005 account-level profile;
- no role field was added;
- no account-type/user-type field was added;
- profile UUID remains the Auth UUID;
- TASK-005 profile RLS remains intact.

---

# 73. Independent Reviewer Focus — Assignment Schema

Inspect the migration and resulting generated types.

Verify:

```text
public.platform_role_assignments
```

contains the binding model:

```text
profile_id uuid
role public.platform_role
created_at timestamptz
PRIMARY KEY (profile_id, role)
```

Verify:

```text
profile_id
→ public.profiles(id)
→ ON DELETE CASCADE
```

Check for prohibited speculative columns.

---

# 74. Independent Reviewer Focus — Grants

Inspect actual database grant statements.

Verify:

```text
anon
  → no assignment-table access

authenticated
  → SELECT only
```

Ensure authenticated users have no INSERT/UPDATE/DELETE privileges.

Do not assume RLS compensates for excessive grants.

---

# 75. Independent Reviewer Focus — RLS

Verify:

- RLS explicitly enabled;
- owner SELECT targets `authenticated`;
- ownership uses current `auth.uid()` against `profile_id`;
- user A cannot enumerate user B;
- no authenticated write policy exists.

Possessing platform `admin` must not bypass these TASK-006 restrictions.

---

# 76. Independent Reviewer Focus — Database Predicate

Inspect:

```text
public.has_platform_role(public.platform_role)
```

carefully.

Verify:

- `SECURITY INVOKER`;
- not `SECURITY DEFINER`;
- `STABLE` where appropriate;
- current `auth.uid()`;
- no target user/profile parameter;
- boolean return only;
- no row leakage;
- explicit EXECUTE grants;
- anonymous execution denied;
- authenticated execution allowed.

A TASK-006 `SECURITY DEFINER` substitution without an approved architecture change is a blocking finding.

---

# 77. Independent Reviewer Focus — Authentication Trust

Verify application-server authorization uses:

```text
auth.getClaims()
```

for identity verification.

Search for authorization decisions based on:

```text
getSession()
client user ID
form user ID
query profile ID
browser role state
unverified JWT decoding
```

Any authorization trust placed in those sources is a security finding.

---

# 78. Independent Reviewer Focus — Auth Metadata and JWT

Search for role authority introduced through:

```text
user_metadata
raw_user_meta_data
app_metadata
custom JWT claims
custom access token hook
Auth Hook
```

None belongs to TASK-006.

---

# 79. Independent Reviewer Focus — Service Role

Search for newly introduced:

```text
service_role
SUPABASE_SERVICE_ROLE
SUPABASE_SECRET
sb_secret_
admin Supabase client
```

No elevated application credential belongs to TASK-006.

Local test fixture setup must not be confused with a production application service-role path.

---

# 80. Independent Reviewer Focus — Application Module

Verify platform authorization lives under:

```text
src/modules/authorization/
```

or a materially equivalent existing authorization boundary.

Review:

- typed platform-role representation;
- runtime validation;
- current-role reader;
- role predicate integration;
- guard behavior;
- fail-closed errors;
- server-only boundary.

Ensure generic application authorization has not been reduced conceptually to future domain-role strings.

---

# 81. Independent Reviewer Focus — Scope Leakage

Search for premature implementation of:

- parent/provider/family models;
- provider ownership/staff;
- organizations/memberships;
- program/session/inventory;
- CRM;
- registrations;
- payments;
- permission/capability framework;
- role hierarchy;
- admin UI;
- role assignment UI/API;
- TASK-007 work.

Any material leakage should be reported against the applicable scope AC.

---

# 82. Independent Reviewer Focus — Generated Types

Verify generated database types accurately contain:

```text
platform_role
platform_role_assignments
has_platform_role
```

and correspond to the migration.

Look for signs of manual fabrication.

Migration and generated type diff must be reviewed as one schema change.

---

# 83. Independent Reviewer Focus — Tests

Ensure tests prove behavior rather than merely execute code.

Review evidence for:

- zero-role new user;
- owner-only assignment read;
- cross-user isolation;
- anonymous denial;
- write denial;
- assigned `admin` → true;
- unassigned `admin` → false;
- duplicate assignment rejection;
- FK cascade;
- Auth regression;
- Profiles regression.

Ensure the normal unit suite remains network-free.

---

# 84. Independent Reviewer Focus — Host Evidence

Do not fabricate local Supabase results.

Use:

```text
REPOSITORY-VERIFIED
HOST-VERIFIED
UNVERIFIED
```

Host evidence supplied by the user may satisfy runtime-only criteria when the Reviewer sandbox cannot reach the authoritative Windows/Podman runtime.

Known host tooling warnings must not be treated as application defects without evidence.

---

# 85. Reviewer Verdict Format

## Findings

For each finding:

```text
Severity:
File/location:
Affected requirement/AC:
Issue:
Impact:
Recommended fix:
```

If there are no blocking findings:

```text
No blocking findings.
```

## Validation Summary

Report:

```text
Architecture:
Database:
RLS/grants:
Authorization:
Security:
Generated types:
Tests:
Host validation:
Scope:
Acceptance Criteria:
```

## Final Verdict

Exactly one:

```text
APPROVE
```

or:

```text
CHANGES REQUIRED
```

Reviewer must not fix findings during the read-only first pass.

---

# 86. Closure Gate

After Reviewer `APPROVE` only:

1. resolve any required closure documentation;
2. commit TASK-006;
3. create the TASK-006 completion tag according to repository convention;
4. update `docs/PROJECT_STATE.md` with concise current state;
5. preserve validation evidence classification.

TASK-007 planning or implementation must not begin before TASK-006 closure is complete.

---

# 87. Expected TASK-006 Outcome

At TASK-006 completion, Elumi360 will have:

```text
verified authenticated identity
        ↓
private application profile
        ↓
platform-global role assignments
        ↓
current-user admin role predicate
        ↓
server-side authorization guard
```

with the initial platform role:

```text
admin
```

while deliberately **not yet** having:

```text
domain membership models
provider identity
parent/family identity
organization membership
provider staff/ownership
business permissions
role hierarchy
role-management UI
admin management workflow
program/session/inventory authorization
CRM authorization
registration/payment authorization
```

The resulting boundary is:

```text
platform-global authorization
        ≠
domain identity/membership
```

TASK-006 stops here.

Do not implement TASK-007.
