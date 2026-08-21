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

TASK-022 extends this same row with nullable public profile fields: alternate
and Simplified Chinese names/descriptions/categories, activity types, bounded
audience ages, region, service area, public address/phone/email, approved HTTP(S)
logo/cover URLs, and a constrained public social-link object. These are
Provider-level business facts, not Locations or activities. Chinese content
falls back to the canonical English field when absent. Public reads remain
active-only and never include import payloads, provenance, claims, memberships,
or Auth data.

## Visibility and access

Anonymous and authenticated clients have only `SELECT` grants. RLS exposes
active providers publicly and hides inactive providers. No normal application
client can insert, update, or delete providers, and no role or membership can
bypass this foundation policy.

The server module `src/modules/providers/server.ts` validates and normalizes a
slug, queries only active providers, and returns safe empty/error results on a
database error. It does not accept an owner/profile identifier.

## Public directory (TASK-012, TASK-017)

The public, read-only directory is available at `/providers`, with active
Provider details at `/providers/[slug]`. Directory search is bounded and
case-insensitive across the database-owned `name`, `slug`, `category`,
`locality`, and `description` fields. Optional category and locality filters
are case-insensitive exact filters. Ranking uses explicit relevance weights for
exact name, name prefix/contains, slug, category, locality, and description,
followed by field completeness and lowercased name, slug, and id tie-breakers.
Pagination is bounded and stable, with one look-ahead row for `hasNextPage`.
User wildcard characters are treated as literal search text. Invalid or
oversized input falls back to safe bounded values.

Only active Providers visible through the existing anonymous/authenticated RLS
and SELECT grants are directory data. Public reads select only the Provider
identity, slug, name, approved descriptive fields, lifecycle status, and
database timestamps. Provider
imports, raw payloads, provenance, and unreviewed/inactive records remain
private and are never queried or rendered by public pages.

Provisioning, ownership, staff, claims, and membership authorization remain
future work owned by their respective tasks.
