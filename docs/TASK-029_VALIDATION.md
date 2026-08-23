# TASK-029 validation

## Acceptance matrix

| Contract area                                | Status    | Evidence                                                                                                                                                              |
| -------------------------------------------- | --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Guest-first discovery IA and navigation      | SATISFIED | `/discover`, updated public navigation, homepage search, footer Provider/family paths                                                                                 |
| Typed Provider-backed discovery              | SATISFIED | `src/modules/discovery/types.ts` defines the stable card/filter/pagination/capability contract; `provider-adapter.ts` maps active/public Providers into it            |
| Canonical categories and Provider links      | SATISFIED | Existing taxonomy public reads remain active-only; discovery category chips link to canonical category routes                                                         |
| Search, category, locality, pagination       | SATISFIED | Discovery query preserves the existing Provider search/filter/pagination contract                                                                                     |
| EN/Simplified Chinese, mobile, accessibility | SATISFIED | Localized resources, semantic headings/labels, responsive controls/cards, locale-selected loading/error boundaries, credential-free E2E                               |
| SEO and truthful states                      | SATISFIED | Discovery/category/directory and dynamic category metadata, route loading/error/empty states; no availability, schedule, review, popularity, or Program data invented |
| Claim and Provider acquisition               | SATISFIED | Provider detail claim CTA remains contextual; discovery and footer link to `/for-providers`                                                                           |
| Privacy and scope                            | SATISFIED | Public reads use active/public Provider and taxonomy boundaries; no Programs, Family schema, or later domains added                                                   |

## Validation evidence

REPOSITORY-VERIFIED:

- `npm run format:check`
- `npm run lint`
- `npm run typecheck`
- `npm test`
- `npm run build`

HOST-VERIFIED on the local reduced Supabase/Next runtime:

- Credential-free public E2E completed: 17 tests covering homepage, discovery,
  category, Provider directory/detail, claim CTA, mobile, EN/ZH, accessibility,
  and one-description-tag metadata behavior.
- Repository regression coverage verifies Chinese client error-boundary copy;
  English remains valid, French never leaks into Chinese output, and server
  loading boundaries resolve the request locale before rendering.
- Existing Provider and taxonomy RLS evidence remains authoritative from
  TASK-027 and TASK-028; TASK-029 adds no schema or authorization mutation.

No TASK-029 mandatory AC remains UNVERIFIED.
