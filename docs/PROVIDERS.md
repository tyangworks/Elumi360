# Provider Foundation

TASK-009 introduces the owner-independent `public.providers` entity. A
Provider can exist before any profile is connected to it; ownership, staff,
claims, and domain memberships belong to TASK-010 or later.

## Canonical fields

- `id`: database-generated UUID primary key;
- `slug`: unique, trimmed lowercase URL-safe identity (`a-z`, `0-9`, and
  single hyphens), at most 120 characters;
- `name`: required trimmed display name, at most 200 characters;
- `status`: `active` or `inactive`, defaulting to `active`;
- `created_at` and `updated_at`: database-maintained `timestamptz` values.

## Visibility and access

Anonymous and authenticated clients have only `SELECT` grants. RLS exposes
active providers publicly and hides inactive providers. No normal application
client can insert, update, or delete providers, and no role or membership can
bypass this foundation policy.

The server module `src/modules/providers/server.ts` validates and normalizes a
slug, queries only active providers, and returns `null` on invalid input or a
database error. It does not accept an owner/profile identifier.

Provider pages, provisioning, ownership, staff, claims, and membership
authorization are intentionally future work.
