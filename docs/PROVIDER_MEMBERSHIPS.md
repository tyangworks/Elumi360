# Provider memberships

Provider ownership and staff access are domain-scoped facts in
`public.provider_memberships`. They are deliberately separate from the
platform-global `public.platform_role` framework and from `public.profiles`.

Memberships have exactly two roles, `owner` and `staff`, and an `active` or
`inactive` lifecycle. The database permits at most one active owner for a
Provider. Provider and Profile deletion cascades their membership rows.

Membership data is private. An authenticated user may read only their own
membership rows, while anonymous callers have no table grant. No normal
application client can create, change, or delete memberships, so this
foundation does not provide self-assignment, claiming, invitations, or staff
management. A later task must define and authorize any provisioning workflow.

Server authorization helpers derive identity from verified Supabase Auth
claims, require an active membership, and optionally require `owner` or
`staff`. Inactive memberships never authorize Provider access.
