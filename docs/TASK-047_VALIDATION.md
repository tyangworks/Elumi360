# TASK-047 validation

## Acceptance-criteria sweep

- AC047-01: SATISFIED — existing claimant-scoped claim identity and statuses
  are extended minimally; no second claim model is introduced.
- AC047-02: SATISFIED — applicant submissions require a bounded relationship
  declaration and preserve verified claimant identity.
- AC047-03: SATISFIED — private evidence accepts only PDF/JPEG/PNG, is limited
  to 5 MB and three files per claim, uses normalized claim-scoped paths, and
  is stored in a non-public bucket with claimant/admin-scoped object policies.
- AC047-04: SATISFIED — admin queue entries expand into reviewable detail with
  declaration, bounded evidence links using short-lived signed URLs, notes, and
  under-review/needs-information/approve/reject actions.
- AC047-05: SATISFIED — review decisions lock the claim, prevent stale
  terminal-state changes, retain decision explanations, and approval uses the
  existing canonical membership relationship.
- AC047-06: SATISFIED — claimant history shows status and a timestamped
  applicant-visible timeline; `needs_information` claims can be resubmitted
  through a claimant-scoped mutation on the same claim with declaration and
  applicant note; column grants and server selects prevent internal notes and
  reviewer identity from claimant-readable table access.
- AC047-07: SATISFIED — duplicate active/pending claims remain blocked and
  non-admin direct reads/reviews remain denied.
- AC047-08: SATISFIED — scope remains Provider claims/evidence/review only;
  no KYC, generic workflow engine, CRM, registration, payment, or notification
  platform was introduced.

## Evidence

- REPOSITORY-VERIFIED: `git diff --check` completed without errors.
- REPOSITORY-VERIFIED: `npm run db:reset`, `npm run db:types`, and
  `npm run typecheck` completed after the TASK-047 migrations were applied.
- REPOSITORY-VERIFIED: full Vitest coverage completed: 61 test files and 237
  tests passed.
- REPOSITORY-VERIFIED: `npm run format:check`, `npm run lint`, and
  `npm run build` completed for the current candidate.
- HOST-VERIFIED: provider-claims RLS integration passed, including claimant
  denial for admin-only columns, the three-row evidence bound, same-claim
  resubmission, and cross-claimant resubmission denial.
- HOST-VERIFIED: admin-operations RLS integration passed, including scoped
  admin claim reads/evidence listing, non-admin denial, rejection/approval
  membership behavior, and audit visibility boundaries.
- HOST-VERIFIED: authenticated Provider claim-to-admin-approval browser flow
  passed after updating the test for the reviewable expandable detail surface,
  including request-information, claimant resubmission, and later approval.
- HOST-VERIFIED: the authenticated browser flow without an evidence upload
- passed on the current candidate. After the local Storage service was
  recovered, the same authenticated browser flow also passed with an evidence
  upload and verified the admin evidence link uses a signed token.
- HOST-VERIFIED: `npm run test:provider-claim-evidence:storage` passed private
  bucket, anonymous/unrelated/provider-relationship denial, admin signed
  access, metadata authorization, MIME/size rejection, failed-upload cleanup
  with a valid slot retry, orphan cleanup, and the three-file count bound under
  concurrent upload attempts.
- REPOSITORY-VERIFIED: evidence storage uses an atomic database trigger with
  the per-claim advisory lock, while failed metadata/resubmission paths invoke
  claimant-authorized cleanup for reservations, metadata, and the private
  object; cleanup is attempted on upload errors as well as later mutation
  failures.
- REPOSITORY-VERIFIED: local Storage recovery used the project-owned Podman
  Supabase restart path; no hosted infrastructure or candidate product code
  was changed to bypass validation.

REPOSITORY-VERIFIED: deterministic `PRE_REVIEW_GATE_PASSED: TASK-047` was
recorded after final candidate evidence registration.

## Final recovery sequence — evidence-reservation regression

The final targeted fix adds a 15-minute lease to evidence reservations. Claim
slot accounting now counts finalized metadata plus only unexpired, metadata-free
reservations. Expired reservations are surfaced through the claimant-scoped
cleanup boundary; the server removes any private object through the Storage API
and then releases the reservation. SQL does not delete directly from
`storage.objects`, preserving Supabase Storage ownership rules. Advisory locks
remain in the storage authorization and metadata-limit paths.

- REPOSITORY-VERIFIED: local database reset, schema lint, and regenerated types
  passed with `20260923000000_task047_evidence_reservation_leases.sql`.
- HOST-VERIFIED: `npm run test:provider-claims:rls` passed.
- HOST-VERIFIED: `npm run test:admin-operations:rls` passed.
- HOST-VERIFIED: `npm run test:provider-claim-evidence:storage` passed after
  validating expired reservation discovery, authenticated private-object
  cleanup/release, valid retry, bounded concurrent uploads, and existing
  authorization/MIME/size/privacy cases.
