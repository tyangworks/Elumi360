# Provider claims

TASK-013 adds a private claim-request boundary between the public Provider
directory and future operations. A signed-in user can submit a pending claim
for an active public Provider. The server derives the claimant profile UUID
from verified `auth.getClaims()`; client payloads cannot choose an identity.

Claim requests are separate from `provider_memberships` and never grant access.
RLS and grants allow an authenticated claimant to insert and read only their own
requests. One pending request is allowed per claimant and Provider; multiple
claimants may be pending while operations review the Provider.

The authenticated claims page presents the claimant's complete database-owned
status history: pending, approved, and rejected. Status is read from the
server boundary and cannot be set by the browser. Approval/rejection and
publication remain admin-only operations.
