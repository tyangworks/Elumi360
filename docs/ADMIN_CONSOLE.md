# Admin Console

TASK-023 adds the Provider-level console at `/admin`. It uses the existing
verified Auth claims and database-owned `admin` platform role; non-admin users
are denied without exposing inactive Providers, imports, claims, or Auth data.

Admins can search and filter the canonical TASK-022 Provider catalog, create a
Provider, edit public profile fields, and activate/deactivate a Provider. The
database RPCs use security-definer functions with an empty search path and
optimistic `updated_at` checks so stale edits fail closed. Existing claim and
import operations remain at `/admin/operations` and are linked from the
console.

TODO-BUSINESS-RULE: The current Provider status enum distinguishes only
`active` and `inactive`; TASK-023 treats deactivate/activate as the safe
archive/restore-compatible lifecycle until a product decision defines a
separate archived state and eligibility rules.
