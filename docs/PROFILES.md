# Profiles Foundation

TASK-005 introduces the private application profile boundary. Each row in
`public.profiles` uses the same UUID as its Supabase Auth user. The table has
only `id`, optional `display_name`, `created_at`, and `updated_at`; email
remains owned by Auth and is not duplicated.

## Security boundary

Profiles are private and owner-only. RLS is enabled, `authenticated` can
select its own row and update only `display_name`, and normal clients cannot
insert or delete rows. The server resolves identity through the verified
TASK-004 `auth.getClaims()` helper and explicitly filters profile queries by
that subject. No profile owner ID is accepted from the browser.

New Auth users receive a profile row through a narrowly scoped database
trigger that inserts only the Auth UUID. The migration also backfills existing
Auth users idempotently. `updated_at` is maintained by a database trigger.

Display names are optional, preserve Unicode, trim surrounding whitespace,
normalize blank input to `NULL`, and are limited to 80 characters without
control characters. They are account presentation data, not roles or public
directory data.

## Application route

Signed-in users can open `/account/profile` to view their verified Auth email
and edit the optional display name. The page independently verifies identity;
the Proxy remains session-refresh and protected-route UX infrastructure, not
the only authorization boundary. `/account` links to the profile page and may
show the saved display name.

## Local validation

The local Supabase stack must already be running with the reduced TASK-003
profile. From `C:\Elumi360`:

```text
npm run supabase:start
npm run supabase:status
npm run db:reset
npm run db:lint
npm run db:types
npm run test:profiles:rls
```

`test:profiles:rls` creates two ephemeral users through public email/password
sign-up and uses only the local public URL and publishable key. It never uses
an admin client and never prints credentials. Reset the local database after
the run; do not run these commands against a linked project.

For the separate browser workflow, start the app with `npm run dev:e2e` and
run `npm run test:e2e:profiles` in another terminal. It verifies protection,
trigger-created profiles, Unicode display-name persistence, and clearing the
optional value. The default `npm run test:e2e` remains credential-free.

## Scope limits

TASK-005 does not add email changes, passwords, roles, RBAC, parent/provider
models, organizations, families, students, avatars, storage, public profiles,
directories, onboarding, billing, or other business data. Schema changes must
use migrations, followed by genuine local type generation; generated database
types must not be hand-edited.
