# TASK-050 Validation — Provider Onboarding, Create & Claim UX Redesign

## Acceptance-criteria matrix

| Criteria                                                                                     | Status    | Evidence target                                                                   |
| -------------------------------------------------------------------------------------------- | --------- | --------------------------------------------------------------------------------- |
| AC050-01–03 canonical Provider Type and Activity Category options; business-only create form | SATISFIED | Server-loaded taxonomy catalog and selector-backed create form                    |
| AC050-04–06 generated technical fields and canonical Provider + Location behavior            | SATISFIED | Existing verified create RPC and initial Location contract preserved              |
| AC050-07–10 relationship selector, requirements, localized validation, application wording   | SATISFIED | Claim form selector, minimum-length guard, EN/FR/ZH copy, application notice      |
| AC050-11–13 private evidence UX, duplicate behavior, A/B security isolation                  | SATISFIED | Client format/size/remove state plus existing server validation/storage/RLS paths |

## Validation evidence

- REPOSITORY-VERIFIED: `npm test` — 62 files and 238 tests passed.
- REPOSITORY-VERIFIED: typecheck, Prettier format check, lint, production build,
  and `git diff --check` passed.
- HOST-VERIFIED: authenticated Provider management/portal and claim browser
  coverage passed 11/11, including mobile, EN/ZH, create, relationship
  selection, application wording, evidence selection, and Provider/Location/
  Program/Session regressions.
- HOST-VERIFIED: Provider claims RLS, Admin operations RLS, and private claim
  evidence Storage security integrations passed.
- UNVERIFIED: no schema migration is expected for this candidate; generated
  database types are unchanged.

## Scope notes

Provider creation reuses active platform taxonomy options loaded server-side and
assigns selected taxonomy through the existing owner-authorized path. Claim
submission preserves verified identity, duplicate behavior, private evidence
storage, and Provider A/B isolation. No Auth rebuild, new ownership model, or
later-domain scope was introduced.
