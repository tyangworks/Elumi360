# TASK-021 — Prototype-to-Production Demo Integration

Status: SPECIFICATION READY / NOT STARTED / BLOCKED

## Objective

Migrate the strongest approved UX and product-direction patterns from
`C:\Elumi360\site-prototype` into the existing Elumi360 Next.js application so
the real localhost application looks and feels substantially like the approved
Sites prototype while preserving production data, authentication,
authorization, Supabase, RLS, and server-side operation boundaries.

This is a controlled integration task. The prototype is a visual and
interaction donor, not a replacement application architecture. Technical PASS
alone is insufficient: the rendered production application must be compared
with the approved prototype direction by an Independent Reviewer and then pass
Human Demo Acceptance.

## Dependencies

- TASK-016 Provider Catalog & Ingestion Foundation — complete.
- TASK-017 Provider Search & Discovery — complete.
- TASK-018 Public Experience & Bilingual UX — complete.
- TASK-019 Authentication, Claim & Admin Experience — complete.
- TASK-020 Public Alpha Release Candidate — closed and authoritative.
- Existing Next.js 16 App Router, typed Supabase SSR clients, UI system,
  localization foundation, Provider modules, claim workflow, and admin
  operations are the production baseline.
- Approved UX donor: `C:\Elumi360\site-prototype`.

The production application remains authoritative. No TASK-022 work may begin
under this task.

## Architectural baseline

- Preserve the modular monolith: routes in `src/app`, domain behavior in
  `src/modules`, shared UI in `src/components`, and technical capabilities in
  `src/lib`.
- Keep Server Components as the default. Use client components only for
  interaction, local form state, and progressive feedback.
- Public Provider reads must use canonical active Provider data through the
  existing Provider server boundary and search/RPC behavior.
- Auth identity must come from verified `auth.getClaims()` through existing
  server helpers. Internal redirects remain sanitized.
- Mutations remain behind existing Server Actions/RPC boundaries.
- Admin operations remain protected by the database-owned `admin` platform
  role and existing server/database authorization checks.
- Preserve existing Supabase migrations, generated database types, grants,
  RLS, import/publication workflow, and private data boundaries.
- Prefer existing shared UI primitives and semantic tokens. Any donor styling
  must be adapted into the production UI system rather than creating a second
  styling or route architecture.

## Binding decisions

1. The production implementation is the only source of truth for behavior,
   persistence, authorization, and data.
2. The prototype may donate visual hierarchy, responsive composition, copy
   patterns, navigation ideas, card/detail presentation, filter interaction,
   status education, and empty/loading/error treatment.
3. Do not copy the prototype's single client-side state machine, hardcoded
   catalog, local-only saved list, simulated account/claim state, fake admin
   actions, hardcoded approval, modal-only routing, or device-local persistence.
4. Prototype concepts that have no approved production owner remain excluded or
   are labeled `Future concept`; they must not be represented as working
   production functionality.
5. Saved-provider functionality is excluded unless an already-approved
   production model is found during implementation. The prototype's own note
   says its saved state is device-local; that behavior must not be ported.
6. No migration is expected. A schema change requires a separate explicit
   design decision in the implementation review and a new migration only if
   genuinely necessary; do not create one merely for presentation.
7. No hosted Supabase mutation, production data change, new credential, paid
   service, or external integration is authorized.

## Scope

### Public visitor experience

- Recompose `/` around the donor's calm, editorial homepage hierarchy:
  eyebrow/current-alpha context, clear family-oriented headline, supporting
  copy, prominent search/browse action, useful quick-search suggestions, and
  honest Provider-level/future-concept explanation.
- Recompose `/providers` around the donor's discovery layout: filter rail or
  mobile filter section, result toolbar, result count, active filter chips,
  sort control where supported by the existing production search contract,
  responsive Provider card grid, and deliberate empty/error/loading states.
- Keep the real query parameters, bounded normalization, deterministic ranking,
  pagination, and active-only Provider visibility.
- Recompose `/providers/[slug]` as a real route with a donor-inspired detail
  presentation: strong Provider identity, category/locality facts,
  description, website action, claim education, and responsive action area.
- Preserve real deep links, not-found behavior, error handling, and website
  security attributes.

### Authenticated claim journey

- Make the claim CTA and explanation visually coherent from Provider detail to
  sign-in and `/account/provider-claims`.
- Explain that claiming is reviewed, not instant approval, without implying
  ownership or membership before the real workflow completes.
- Present database-owned Pending, Approved, and Rejected history clearly and
  bilingually, with confirmation feedback from the existing Server Action.
- Preserve safe return paths and verified identity.

### Admin experience

- Recompose `/admin/operations` using the donor's focused operations-workspace
  hierarchy: clear queue sections/tabs or equivalent, statuses, readable rows,
  empty states, actionable controls, and confirmation feedback.
- Cover the existing import publication queue and claim review queue.
- Add a data-quality presentation only from data already exposed by the
  existing authorized admin boundary. Do not expose raw import payloads,
  claimant private data, secrets, or invented metrics.
- Keep Publish, Approve, and Reject connected to existing authorized actions;
  no client-only queue state may be presented as completed work.

### Shell and mobile

- Adapt the donor's sticky/compact navigation, active state, language control,
  and mobile menu into `AppShell` and its existing authenticated composition.
- Support English and Simplified Chinese on the required journeys. French
  remains supported where the current localization contract requires it but is
  not the primary visual acceptance language.
- Validate approximately 375px, 768px, and desktop widths with no horizontal
  overflow, reachable controls, usable cards, and readable status/action
  layouts.

## Out-of-scope

- Programs, Sessions, Occurrences, Inventory, Attendance, Enrollment,
  Renewal, Reviews, Payments, CRM, Messaging, notifications, analytics,
  Provider Growth OS, or any later marketplace domain.
- Saved providers, favorites, family shortlists, or account-synced bookmarks
  unless separately approved production persistence already exists.
- New Provider fields, schema changes, migrations, generic RBAC, role
  management, membership management UI, service-role clients, OAuth providers,
  crawlers, import sources, or hosted deployment work.
- Replacing real routes with a client-only prototype shell or adding a second
  application under production.
- Prototype metrics such as “128 published providers”, “2.4d turnaround”,
  simulated identities, or fixture-only statuses unless the real authorized
  data boundary supplies an equivalent value and the product decision is
  documented.

## Prototype-to-production component mapping

| Prototype surface | Current production route/component | Reusable visual/interaction pattern | Production backend/data source | Required migration work |
|---|---|---|---|---|
| Homepage hero, current-alpha label, search suggestions, future-concept callout | `src/app/page.tsx`, `src/components/shared/app-shell.tsx`, `src/lib/i18n/messages.ts` | Editorial hero, prominent search, quick query links, honest current/future context | Existing `/providers` URL contract and canonical Provider search; static localized copy | Recompose homepage and add approved bilingual keys; suggestions must navigate/use real query parameters |
| Provider directory shell | `src/app/providers/page.tsx` | Two-column directory, filter rail, toolbar, card grid, generous spacing | `getPublicProviders`, `getPublicProviderFilterOptions`, `search_public_providers`, active Provider RLS | Adapt layout and primitives; preserve server-rendered query/pagination behavior |
| Search | `src/app/providers/page.tsx`, `src/modules/providers/server.ts`, `src/modules/providers/types.ts` | Search-first control, useful examples, clear submission and refresh behavior | Existing bounded `q` search and explainable ranking RPC | Connect donor affordances to query params; do not implement client substring filtering or alter ranking without approval |
| Filters | `src/app/providers/page.tsx` | Category/locality controls, clear-all action, mobile grouping | Existing active Provider filter options and exact filters | Add responsive presentation and localized labels; preserve normalized values and unavailable-options state |
| Sort | `src/app/providers/page.tsx`, Provider search boundary | Visible sort affordance if a supported production sort exists | Existing search/ranking contract only | Confirm supported sort semantics before implementation; if not supported, omit or label as future rather than fake “Recently added” behavior |
| Result count | `src/app/providers/page.tsx` | Compact count beside result heading | Existing page result and pagination contract | Present only count available without inventing a total; define wording for current page vs total as a TODO-BUSINESS-RULE if needed |
| Filter chips | Directory route/shared discovery component to be introduced under production boundaries | Removable query/category/locality chips and clear state | URL search params and existing normalization | Add accessible chip controls that update the real route; preserve back/refresh/deep-link behavior |
| Empty states | `src/components/shared/status.tsx`, directory route | Dashed/soft empty panel, explanation, recovery suggestions | Empty result from real Provider search; localized status resources | Improve composition and add actionable real searches/clear link; no fake results |
| Loading/error states | `src/app/providers/loading.tsx`, `src/app/error.tsx`, `src/components/shared/status.tsx` | Skeleton/quiet error treatment with clear recovery | Existing route loading/error boundaries and safe server errors | Align visual treatment with donor while preserving `aria-busy`, alerts, retry semantics, and no raw errors |
| Provider cards | Directory route or `src/modules/providers` presentation component | Visual header/art treatment, metadata, verified/status accent only where factual, clear detail CTA | Canonical active Provider fields (`name`, `slug`, `description`, `category`, `locality`, `website_url`) | Extract reusable production card; donor color/icon treatment must not imply ratings or unsupported verification |
| Provider detail | `src/app/providers/[slug]/page.tsx` | Strong identity header, fact grouping, future-concept note, prominent claim action | `getPublicProviderBySlug`, verified auth claims, real claim route | Recompose server page; preserve active-only lookup, not-found/error, website link, sign-in return, and no modal-only dependency |
| Claim CTA/explanation | Detail route, `src/app/account/provider-claims/page.tsx`, `src/modules/providers/claim/components/claim-form.tsx` | Reviewed-workflow education and sequential “find/sign in/submit/review” explanation | Existing Auth claims, claim Server Action, claim RLS/status history | Add localized explanatory presentation; CTA must continue to real sign-in/claim flow |
| Claim status UX | `/account/provider-claims`, claim server/types/components | Status badges/cards, submitted confirmation, Pending/Approved/Rejected distinction | `getCurrentProviderClaims`, claimant-scoped RLS, existing review actions | Improve hierarchy and feedback; status remains database-owned and never client-set |
| Mobile navigation | `src/components/shared/app-shell.tsx`, account layout composition | Compact header, menu disclosure, active navigation, language switch | Existing AppShell auth/admin visibility and locale cookie/action | Adapt shared shell accessibly; do not add prototype view switching or expose admin to unauthorized users |
| English/Chinese | `src/lib/i18n/messages.ts`, `src/lib/i18n/server.ts`, `LanguageSwitcher` | Parallel concise copy, bilingual status/education patterns | Existing `en`/`zh` locale resolution and typed messages | Add only owned TASK-021 keys; preserve locale-neutral URLs, HTTP-only preference cookie, and translated metadata |
| Admin claims | `/admin/operations`, `src/modules/admin/operations/components/operations-panel.tsx` | Queue tabs/sections, status labels, compact row actions, success notice | `getAdminOperations`, `reviewProviderClaimRequest`, database `admin` role/RPC | Recompose existing panel; keep approve/reject Server Actions and pending/error feedback |
| Admin imports | Same admin route/module | Import queue rows, publication status, clear publish action | Existing private import review boundary and `publishProviderImportRecord` | Present only authorized normalized review fields; preserve pending/invalid/duplicate/publication rules |
| Admin data-quality presentation | Existing admin operations data only; no current public route | Donor's “Data quality” concept, warning about private raw data | Existing import normalized fields/status/errors only if already exposed by admin server boundary | First verify available fields; otherwise keep a clearly labeled future concept or extend only an approved read boundary without exposing raw payloads |
| Confirmation feedback | Claim form and operations panel | Inline success/error notice with readable status and dismiss/retry affordance | Existing Server Action return state and localized errors | Improve shared feedback composition; no “demo action recorded locally” copy |

## Routes and components

Expected implementation ownership, subject to the Developer's final file
breakdown:

- `src/app/page.tsx`: homepage composition only.
- `src/app/providers/page.tsx`: directory route composition and real URL state.
- `src/app/providers/[slug]/page.tsx`: detail route composition and claim CTA.
- `src/app/admin/operations/page.tsx`: protected admin page composition.
- `src/components/shared/app-shell.tsx`: shared navigation/footer/mobile shell.
- `src/components/shared/status.tsx` and `src/components/ui/*`: reusable
  status and primitive styling.
- `src/modules/providers/*/components`: Provider/claim-specific cards,
  filters, chips, detail sections, and claim education where reusable.
- `src/modules/admin/operations/components`: authorized queue presentation and
  feedback only; actions remain in the existing module action boundary.
- `src/lib/i18n/messages.ts`: typed English/Chinese copy for all new UI.

Do not add a prototype `View` state, fake catalog, alternate layout root, or
prototype-specific persistence module.

## Data boundaries

- Public UI may read only active canonical Provider fields already exposed by
  `getPublicProviders`/`getPublicProviderBySlug` and existing public RLS.
- Search, filters, pagination, and any supported sort must remain bounded,
  normalized, deterministic, and explainable at the existing server/RPC
  boundary.
- Claim status is read from claimant-scoped server data; the browser may not
  choose claimant identity or status.
- Admin import and claim rows come from `getAdminOperations` only. Raw payloads,
  provenance details not already intended for the queue, profiles, memberships,
  role assignments, and unrelated private records remain private.
- UI must not infer “verified”, “popular”, “trusted”, “published count”,
  turnaround, or other business signals from prototype decoration.
- No schema or migration is part of the planned baseline.

## Authorization boundaries

- Anonymous visitors may browse active Providers and reach sign-in for claim.
- Authenticated users may submit/read only their own claims through existing
  verified identity and RLS.
- Admin navigation and operations remain gated by verified Auth claims and the
  existing database-owned `admin` platform role.
- Publish/approve/reject controls must invoke existing server-authorized
  actions and reflect their returned result; optimistic UI must not claim a
  durable state before success.
- Unauthorized users must not see an admin queue, admin metrics, raw import
  content, claimant IDs, or private claim history.

## Localization

- Required acceptance locales: English and Simplified Chinese.
- Add typed message keys for navigation, homepage, discovery, filter chips,
  sort/count wording, Provider card/detail, claim education/status, admin queue,
  data-quality warnings, feedback, empty/loading/error states, and future
  concept labels where used.
- Use locale-neutral URLs and the existing locale preference mechanism.
- Do not leave donor English-only strings in required journeys or use client
  `lang` state as the authoritative locale.
- Preserve French resources and avoid unrelated translation churn.

## Mobile requirements

- At approximately 375px, the header/navigation must be operable without
  horizontal overflow; the menu and language switcher must be keyboard and
  screen-reader usable.
- Homepage search must stack cleanly and remain usable with long Chinese text.
- Directory filters must collapse/reflow into an understandable mobile group;
  cards become one column; chips wrap; result count and sort remain visible.
- Detail claim/website actions must be full-width or otherwise comfortably
  tappable; fact groups must reflow.
- Claim history and admin queue rows must remain readable and actionable,
  including inline feedback and long Provider names.

## Visual acceptance

Independent Reviewer compares rendered production pages against the approved
prototype at desktop and approximately 375px mobile. Acceptance requires:

- coherent donor-inspired color, spacing, typography hierarchy, card surfaces,
  action emphasis, status accents, and calm editorial composition;
- a visibly related homepage, directory, detail, claim/status, shell, and admin
  experience, without requiring pixel-identical markup or copying donor code;
- consistent use of production tokens/primitives and accessible focus states;
- no prototype-only fake content presented as real product behavior;
- no clipped controls, horizontal overflow, unreadable bilingual copy, or
  contradictory current/future messaging.

The Reviewer must record rendered visual evidence and identify any intentional
deviation from the donor direction.

## Product acceptance

- The current Provider catalog remains the source of truth and pages render
  real active Providers at localhost.
- Search/filter behavior is real, deterministic, refreshable, deep-linkable,
  and consistent with the existing Provider search contract.
- Cards and detail pages show only approved canonical facts.
- Claim education makes the reviewed nature of the workflow understandable.
- Claim status reflects real Pending/Approved/Rejected data and confirmation
  feedback reflects real action results.
- Admin users can understand and complete the existing import publication and
  claim review funnel without fake queue state.
- Data-quality presentation never leaks private import payloads or claimant
  data.
- Future domains are excluded or clearly labeled as future concepts.

## User journey acceptance

Visitor journey:

1. Open `/` in English and Simplified Chinese.
2. Follow homepage search/browse affordances to `/providers`.
3. Search using a real query; apply category/locality filters; observe result
   count/chips and supported sort behavior; clear and refresh the state.
4. Open a real Provider detail page.
5. Understand why/when to claim, then follow the CTA while anonymous.
6. Sign in through the existing safe return flow, submit a real claim, and see
   confirmation and status history.

Admin journey, using an authorized local account:

1. Reach `/admin/operations` only when authorized.
2. Review import and claim queues and their localized empty/status states.
3. Publish an eligible imported Provider, approve a claim, or reject a claim
   using the existing server actions.
4. See confirmation feedback and verify the resulting real state after reload.

## Admin acceptance

- Non-authenticated and non-admin requests fail closed using existing behavior.
- Admin queue presentation distinguishes imports, claims, and any data-quality
  view without inventing unrelated dashboard metrics.
- Publish is available only for eligible pending imported records.
- Approve/reject invokes the existing atomic claim-review workflow and shows
  safe localized success/failure feedback.
- Raw import payloads and private claimant details never render.
- Admin actions remain safe on double submit, refresh, error, and stale data.

## Regression requirements

- Existing Provider search ranking, bounded inputs, wildcard handling,
  pagination, active-only visibility, and not-found/error behavior remain
  unchanged.
- Existing Auth callbacks, safe redirects, locale cookie behavior, claims RLS,
  membership promotion, admin authorization, import publication, and response
  security headers remain unchanged.
- Existing supported French behavior must not regress outside intended visual
  copy additions.
- No saved-provider, future-domain, or prototype simulation behavior appears
  in production.

## Tests / E2E

Developer must add or update focused tests for:

- homepage and directory rendering in English/Chinese;
- URL-backed search, filters, chips, supported sort, result/count wording,
  clear/reset, empty, loading, and error states;
- Provider card/detail CTA and safe anonymous-to-sign-in return path;
- claim Pending/Approved/Rejected display and real confirmation feedback;
- protected admin queue rendering, publish/approve/reject feedback, and safe
  empty/error states;
- mobile semantic/accessibility checks at approximately 375px, including
  keyboard navigation and no horizontal overflow;
- no public exposure of imports, raw payloads, claims, memberships, profiles,
  roles, or fake prototype state.

Required repository gates after implementation:

```text
npm run format:check
npm run lint
npm run typecheck
npm test -- --run
npm run build
npm run test:e2e:ci
git diff --check
```

If implementation unexpectedly requires schema/RLS work, stop for review and
follow the repository migration → reset → lint → types → affected RLS workflow.
Do not treat unavailable host-only checks as PASS.

## Security checklist

- [ ] No service-role/admin Supabase client introduced.
- [ ] No client-trusted identity, owner/profile UUID, claim status, or admin
      permission.
- [ ] All admin controls remain behind verified Auth identity and existing
      database authorization.
- [ ] Safe internal redirects remain enforced; no open redirect is added.
- [ ] Public pages expose only active canonical Provider fields.
- [ ] Raw imports, provenance/private payloads, claims, memberships, profiles,
      and role assignments remain private.
- [ ] No secrets, tokens, passwords, personal information, or real production
      values are added.
- [ ] No unsafe external links or weakened website-link attributes.
- [ ] No browser persistence is used to simulate production claim/admin state.
- [ ] Locale remains presentation-only and is not used for authorization.

## Acceptance Criteria

1. TASK-021 implementation uses the production Next.js/Supabase architecture;
   the prototype simulation architecture is absent.
2. Homepage, directory, Provider detail, shell, claim/status, and admin pages
   visibly adopt the approved donor direction at desktop and ~375px mobile.
3. Real Provider search/filter/pagination and any supported sort remain
   authoritative and URL/deep-link safe.
4. English and Simplified Chinese cover the required public, claim, and admin
   journeys.
5. Visitor and authorized-admin journeys complete against real production
   boundaries, including confirmation after mutations.
6. Empty/loading/error, accessibility, mobile, and privacy regressions pass.
7. No later product domain, saved-provider function, fake admin action, fake
   approval, client-only auth, migration, or hosted mutation is introduced.
8. Independent Reviewer approves both technical behavior and rendered visual
   comparison.
9. Human Demo Acceptance occurs after Developer and Independent Reviewer
   approval and before any public Preview deployment.

## Definition of Done

- Developer implementation is complete with focused unit/component/E2E tests.
- Required repository and applicable host validation gates are recorded with
  repository-verified vs host-verified classification.
- Security/privacy review is complete.
- Independent Reviewer has compared the rendered production application with
  the approved prototype and marked APPROVE.
- Any TODO-BUSINESS-RULE items (especially unsupported sort or count semantics)
  are resolved or explicitly accepted before closure.
- Human Product Gate records HUMAN DEMO ACCEPTANCE.
- Only then may the task be considered ready for Preview deployment.

## Developer instructions

- Read this specification and the referenced `/docs` before implementation.
- Inspect donor code for patterns, but port only clean, production-compatible
  presentation and interaction ideas.
- Keep changes localized to existing route/module/shared boundaries and avoid
  unrelated refactors.
- Reuse/adapt existing primitives and typed i18n resources.
- Preserve production behavior first; when donor behavior conflicts with a
  production contract, retain production behavior and document the visual
  compromise.
- Do not create migrations unless a genuinely necessary blocker is proven and
  separately reviewed.
- Do not start TASK-022.

## Reviewer focus

- Compare real rendered production pages—not source code alone—with the
  approved Sites prototype at desktop and approximately 375px mobile.
- Verify the visual/product direction is coherent across public, auth/claim,
  status, and admin surfaces.
- Confirm every visible action is real, authorized, persisted where applicable,
  and safe after refresh; specifically look for prototype simulation leakage.
- Check the current/future boundary and ensure Programs, Sessions, Occurrences,
  Inventory, Attendance, Enrollment, Renewal, Reviews, Payments, CRM,
  Messaging, and Provider Growth OS are not presented as implemented.
- Test English and Simplified Chinese, keyboard access, focus, mobile overflow,
  empty/loading/error states, and privacy boundaries.
- Technical PASS without visual comparison is not approval.

## Human Product Gate

After Developer implementation and Independent Reviewer `APPROVE`, TASK-021
must enter `HUMAN DEMO ACCEPTANCE`. The human gate is required before public
Preview deployment and must not be auto-declared by technical validation.

