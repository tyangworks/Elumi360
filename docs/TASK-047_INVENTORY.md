# TASK-047 inventory gate

## Existing Auth and claim identity

- Authenticated server identity is derived from `getVerifiedAuthClaims()`;
  `sub` is the Supabase Auth/profile UUID.
- `provider_claim_requests.claimant_profile_id` is the existing applicant
  relationship and is already written from verified claims, not from a client
  supplied profile ID.
- RLS currently scopes claimant reads/inserts to the verified claimant. Pending
  claims do not authorize Provider edits; approval promotes the existing
  `provider_memberships` relationship.

## Existing claim schema and statuses

The existing `provider_claim_requests` table contains Provider, claimant,
status, and created/updated timestamps. Its current enum begins with
`pending` and `withdrawn`; later migrations may extend it for review decisions.
The existing partial uniqueness boundary prevents a claimant from creating a
second active/pending claim for the same Provider. The task will extend this
domain minimally and will not create `provider_claims_v2` or another claim
model.

## Existing applicant and approval paths

- Applicant submission is `submitProviderClaim` and the authenticated account
  claims page is `/account/provider-claims`.
- Admin queue reads through `get_admin_claim_requests` and reviews through
  `review_provider_claim_request`; approval creates the canonical active owner
  membership, while rejection changes only the existing claim relationship.
- Admin review currently renders in `/admin/operations`; TASK-047 will route
  rows to a reviewable claim detail surface rather than blind list actions.

## Existing audit, storage, and notification capabilities

- `admin_audit_events` and `record_admin_audit_event` are the existing private,
  server-attributed audit boundary. Claim review is already an auditable
  action/target pair.
- No existing private evidence bucket, signed-access helper, or notification
  platform was found in the repository. TASK-047 therefore adds one bounded
  private storage path only; it does not build an email platform.
- Evidence must be stored under a claim-scoped non-public path, with server
  validation, normalized filenames, a small count/size bound, and PDF/JPEG/JPG/
  PNG allowlisting. Any applicant/admin link must be short-lived and scoped.

## Existing lifecycle and authorization boundaries

Provider public visibility remains active-only. Claimant detail/timeline is
claimant-only; review detail, evidence access, internal notes, and decisions
are admin-only. Decision mutations must lock the claim and remain safe under
concurrency. Applicant resubmission must not create a second active claim.

## Composition decision

Extend the existing claim table, functions, audit target, and UI boundaries
minimally. Do not introduce a duplicate auth, ownership, claim, workflow, KYC,
CRM, registration, payment, or generic workflow engine model.
