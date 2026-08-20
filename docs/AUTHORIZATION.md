# Authorization

Elumi360 separates three layers of identity and authorization:

- `auth.users` is the authenticated identity.
- `public.profiles` is the application account profile and uses the same UUID.
- `public.platform_role_assignments` contains platform-global authorization assignments.

## Platform-global roles

`public.platform_role` is reserved for roles whose meaning applies across the Elumi360 platform. TASK-006 defines only `admin`. A normal authenticated account may have zero assignments; there is no default member role. Assignments are database-owned and have a composite identity of `(profile_id, role)`.

Parent, provider, family, provider-staff, organization, and other resource-scoped identities or memberships are not platform roles. They must be modeled by their future owning domains.

The assignment table grants `SELECT` only to `authenticated`, and its RLS policy limits reads to rows whose `profile_id` equals the current `auth.uid()`. Anonymous users have no table access, and normal users—including users assigned `admin`—cannot insert, update, or delete assignments. No role-management UI, API, or Server Action exists.

`public.has_platform_role(p_role)` derives the current identity from `auth.uid()` and returns only a boolean. It is `STABLE` and `SECURITY INVOKER`, so it runs with the caller's ordinary privileges and RLS. Anonymous execution is denied; authenticated execution is explicitly granted. Future enum values require migrations.

Server authorization helpers are under `src/modules/authorization/`. They establish identity with `auth.getClaims()`, query the verified current profile UUID, and fail closed on invalid input or database errors. They do not trust client identity, browser state, Auth metadata, custom JWT claims, or `getSession()` as authorization proof. No application service-role/admin client is used.

If a future domain RLS design genuinely requires privileged helper behavior, that separate task must own a private-schema, tightly scoped `SECURITY DEFINER` review. TASK-006 does not introduce one.
