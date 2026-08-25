# TASK-046 inventory gate

## Auth and profile identity

Authenticated server identity is derived from `getVerifiedAuthClaims()`; the
verified `sub` is the Supabase Auth/profile UUID. Client payloads do not supply
or override the actor identity.

## Existing Provider relationships

- `provider_memberships(provider_id, profile_id, role, status)` is the
  authoritative management relationship. Provider creation inserts the
  creator's active owner membership atomically with the Provider.
- `provider_claim_requests(provider_id, claimant_profile_id, status)` is the
  claimant-owned claim relationship. Claimant RLS is scoped to the verified
  claimant profile, and the existing lifecycle states are `pending`,
  `withdrawn`, `approved`, and `rejected`.
- A pending claim does not grant Provider management membership. Approved
  claims and managed Providers remain distinct existing relationships.

## Provider lifecycle and creation flow

Provider lifecycle is represented by the existing `active`/`inactive` status.
Public Provider reads remain restricted to active Providers. Authenticated
Provider creation is reached from `/provider/create`, while `/provider` is the
authenticated account-level workspace entry point. The canonical creation RPC
creates the Provider, active owner membership, and optional initial Location in
one transaction.

## Workspace guard and context resolution

`/provider` requires verified authentication and composes the caller's
manageable Providers with claimant-scoped claim rows. Provider management
context is resolved from active membership rows; claimant-only rows do not
become management context and do not create a parallel ownership model.

Public claim links preserve their safe Provider context through the existing
claim route. Claim submission derives the applicant profile from verified Auth
claims and never trusts a client-supplied applicant UUID.

## Duplicate and approval relationships

Existing duplicate detection is reused for Provider creation and guides a
likely duplicate toward Claim. Existing active claim uniqueness/duplicate
handling is reused so a second active claim is returned or rejected rather than
inserted. Claim approval remains the existing relationship transition; approval
does not introduce a second auth, ownership, or claim schema.

## Composition decision

TASK-046 composes the existing Auth/profile, Provider, Location, membership,
and claim relationships. No new schema, duplicate portfolio model, or second
authorization/ownership model is introduced beyond the migration required to
make canonical Provider creation server-generate technical fields and persist
the optional initial Location atomically.

## Isolation boundary

Provider A and Provider B data remain isolated by the existing membership and
claimant-scoped RLS relationships. Server-side authorization derives the
verified caller and relational membership; client-provided Provider IDs,
technical fields, and applicant identity are not authority-bearing.
