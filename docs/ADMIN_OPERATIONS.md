# Admin operations

TASK-014 adds the smallest platform-admin boundary required for Public Alpha.
Only an authenticated account with the database-owned global `admin` role can
read the operational lists or invoke the publication and claim-review RPCs.

Pending imported records with a linked Provider may be published. Publication
atomically activates the Provider, marks the import record `published`, and
completes its batch when no pending records remain. Invalid and duplicate
records are not publishable. Raw import payloads remain private and are not
rendered in the operations page.

Pending Provider claims may be rejected or approved. Rejection changes only the
claim status. Approval atomically creates or promotes the claimant's active
Provider-scoped owner membership. An active owner belonging to another profile
causes the transaction to fail without changing the claim or membership.

There is no role-management UI, generic permission framework, bulk operation,
impersonation, membership-management workflow, or later product-domain admin
surface. TASK-019 keeps `/admin/operations` undiscoverable to unauthenticated
and non-admin users while preserving the existing publication and claim review
server actions. TASK-015 owns final launch-readiness integration and operations
review.
