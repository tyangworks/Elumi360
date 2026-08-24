# TASK-042 Validation

Candidate scope: Provider profile and Location management. Provider members may
edit public profile fields and existing Locations through server-authorized
actions. Provider UUID, slug, provenance, timestamps, and claim identifiers are
system-managed. TASK-030 Locations remain the physical-address authority;
legacy Provider address data is preserved but is not editable or rendered as a
second public address. Public and draft preview surfaces expose only the
intended public projection.

## Acceptance-criteria sweep

| Area                                                            | Status    | Evidence                                                                                                                              |
| --------------------------------------------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Profile create/edit and optimistic conflict handling            | SATISFIED | Focused authenticated browser suite 9 passed; Provider portal RLS and existing concurrency checks passed. HOST-VERIFIED.              |
| Location create/edit/status/default lifecycle                   | SATISFIED | Focused authenticated browser suite plus Location RLS and concurrency checks passed. HOST-VERIFIED.                                   |
| System-managed slug and server-derived membership authorization | SATISFIED | TASK-042 migration removes slug writes; portal RLS regression verifies a malicious slug payload is ignored. HOST-VERIFIED.            |
| Public/draft projection and no management-only data             | SATISFIED | Authenticated profile update and safe draft projection browser test passed; public E2E suite 17 passed. HOST-VERIFIED.                |
| Provider A/B isolation and Auth boundaries                      | SATISFIED | Provider portal and Location RLS integration checks passed; anonymous/auth boundaries covered by browser suites. HOST-VERIFIED.       |
| Mobile, accessibility, EN/ZH                                    | SATISFIED | Existing responsive ProviderShell/forms, accessible labels/regions, and Chinese authenticated browser coverage passed. HOST-VERIFIED. |
| Out-of-scope boundaries                                         | SATISFIED | No media CMS, ownership redesign, CRM, payments, enrollment, or TASK-045+ work added. REPOSITORY-VERIFIED.                            |

## Validation evidence

Evidence is recorded only as `REPOSITORY-VERIFIED`, `HOST-VERIFIED`, or
`UNVERIFIED`.

- `REPOSITORY-VERIFIED`: format check, lint, typecheck, full unit suite (61
  files / 233 tests), and production build completed.
- `HOST-VERIFIED`: local database reset, schema lint, regenerated database
  types, Provider portal/Location RLS and concurrency checks, focused
  authenticated E2E (9), and public E2E (17) completed.
- `UNVERIFIED`: none before the deterministic PRE_REVIEW_GATE.

## Security and data notes

- Provider profile updates no longer send or update `slug`; the edit control is
  read-only and the authoritative RPC ignores a client-supplied slug.
- Provider profile updates no longer send or update `public_address`; existing
  legacy values are preserved while Location CRUD remains the address mutation
  path, and public surfaces render Location data instead of a second address.
- Location mutations continue to derive membership from verified Auth identity
  and the relational Provider/Location record; route IDs are not authorization.
- No secrets, credentials, private Auth data, or service-role values are
  included in this evidence.
