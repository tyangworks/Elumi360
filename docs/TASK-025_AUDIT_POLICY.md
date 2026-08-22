# TASK-025 audit and operational safety policy

The `public.admin_audit_events` ledger is append-oriented and records only
material Provider, import, export, membership, and administrator claim-review
activity. Successful database mutations are written by database triggers in
the same transaction as the mutation. Failed, invalid, conflict, duplicate,
and retry attempts are written at the authenticated server boundary with a
request correlation ID. A failed audit write never changes the original
business result, and the boundary reports the failure to its caller.

Audit summaries are allowlisted and redacted. They may contain bounded status
transitions, safe outcome counts, a bounded reason, and a correlation ID. Raw
CSV, payloads, Auth data, claimant evidence, secrets, tokens, and contact data
are not stored. Claimant submissions are deliberately not audit events; only
the admin review decision is recorded.

Administrators recover work by filtering the audit history by action, target,
outcome, and correlation ID, then retrying the owning idempotent operation.
Import retries continue to use the existing `(source_key, source_run_id,
source_record_id)` idempotency contract. Stale Provider edits remain explicit
conflicts and must be reloaded before retrying. No hard delete or silent retry
is provided.

Retention duration and archival/deletion ownership are not yet product-policy
decisions and remain `TODO-BUSINESS-RULE`; until resolved, the append-only
local/hosted retention follows the database backup and access-control policy.
The ledger has no public read path and direct table writes/reads are revoked;
administrators use the filtered RPC and `/admin/audit` view.
