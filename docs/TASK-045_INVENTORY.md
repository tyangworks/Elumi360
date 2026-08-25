# TASK-045 inventory gate

## Identity and authorization

Authenticated server identity is derived from `getVerifiedAuthClaims()` and its
`sub` is the Supabase profile UUID. `/provider` currently requires verified
authentication, but its existing data path (`provider_list_manageable`) only
returns rows joined to the caller's active `provider_memberships`.

## Existing relationships

- `provider_memberships(provider_id, profile_id, role, status)` is the
  authoritative managed-Provider relationship. A created Provider is inserted
  with an active owner membership by `provider_create_for_owner`.
- `provider_claim_requests(provider_id, claimant_profile_id, status)` is the
  claimant-owned relationship. RLS permits a claimant to read only their own
  requests; the current enum supports `pending`, `withdrawn`, `approved`, and
  `rejected`.
- Provider lifecycle is `active` or `inactive`. Public reads are limited to
  active Providers; inactive claimed records therefore remain represented by
  their claim status without exposing private Provider data.
- `provider_create_for_owner` creates the Provider and membership atomically;
  `/provider/create` is already authenticated and returns to `/provider`.
- `/claim` routes to the authenticated claim workspace, and claim submission
  derives `claimant_profile_id` from verified claims. Pending claims do not
  create memberships and cannot call member-only mutations.

## TASK-045 composition decision

No schema or duplicate portfolio model is required. The account workspace can
compose the existing active membership rows and claimant-scoped claim rows,
with active Provider display data loaded only for the caller's claim IDs. The
provider context selector will continue to be built exclusively from active
managed membership rows; claim cards will have no provider-management links.
