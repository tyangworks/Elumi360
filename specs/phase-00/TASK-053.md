# TASK-053 — Provider Portal Post-Closure Acceptance Corrections

Status: AUTHORIZED after TASK-052 CLOSED and TASK-053 baseline preparation.
This is the final Provider Portal correction task in the current wave; hard
stop before TASK-054. No product implementation may begin until this
specification is committed and the deterministic TASK-053 baseline includes
it.

## Objective

Correct the Provider/account regressions found through additional real manual
acceptance after TASK-052. Establish one authoritative current Elumi360
runtime, make account/profile and Provider entry behavior truthful, preserve
the account-level Provider Workspace at zero Providers, repair and prove real
sidebar navigation, and finish the existing Provider Portal with a coherent
professional desktop/mobile experience. This task does not create a new
Provider, account, ownership, upload, or design-system architecture.

## Execution contract and ordering

The following order is binding:

1. Persist this canonical specification, update `specs/MASTER_TASK_INDEX.md`
   and the durable Provider UX contract if needed, and commit planning-only
   changes according to repository conventions.
2. Initialize or repair the deterministic TASK-053 baseline so this
   specification and planning contract are included. Do not implement product
   code before that baseline exists.
3. Pass the Runtime Truth Gate, reproduce the reported defects on the
   authoritative runtime, and record evidence before fixes.
4. Implement, validate, run the full `PRE_REVIEW_GATE`, obtain Worker B Cycle
   1 exhaustive real-host review, remediate/re-review as required, close only
   after explicit `APPROVE`, then stop before TASK-054.

All ordinary implementation, test, migration, and local-runtime failures are
subject to current self-healing governance. Unknown/unrelated processes,
hosted Supabase, secrets, destructive database operations, and later-task
scope remain escalation boundaries.

## A. Binding Runtime Truth Gate — ports 3000 and 3100

Before acceptance, mechanically inspect both `http://localhost:3000` and
`http://localhost:3100` and record for each listening process: port, PID,
executable, working directory, command line where available, Elumi360
ownership, repository HEAD served where determinable, and whether it is
stale. Also record process ancestry and HTTP/runtime evidence when process
metadata is restricted by Windows.

The repository configuration is the source of truth for the canonical E2E
runtime: `npm run dev:e2e` and `npm run start:e2e` use port 3100; ordinary
development uses the Next fallback at port 3000 unless explicitly configured.
Do not assume a browser tab is current merely because it renders Elumi360.
If multiple Elumi360-owned instances exist, safely converge to one current
authoritative runtime. Never kill unknown or unrelated processes. Host
acceptance evidence must identify the authoritative port, process/runtime
identity, and candidate HEAD/build relationship.

## B. Minimal account-profile contract

First inventory the current Auth/profile schema, server identity boundary,
existing account security surface, and available media/storage capabilities.
Then implement only the useful minimal account center contract supported by
the existing architecture:

- display name;
- clearly shown login email, read-only unless current Auth safely supports
  changing it, with verification state where available;
- optional contact phone;
- preferred language;
- timezone;
- explicit action/link to the current Account Security surface; and
- logout from appropriate account navigation.

Do not add government ID, date of birth, home address, payment data, or other
unnecessary sensitive data. Avatar/profile photo is allowed only if the
existing media/storage architecture supports it without another upload
subsystem. Provider name, address, category, website, and other business
fields remain Provider management data and must not be duplicated into the
personal account profile.

Add profile schema fields only if the inventory proves they are necessary.
Any schema change must follow exactly: new migration → local DB reset → lint
→ regenerate database types → typecheck/tests. Generated types must never be
manually edited. Preserve verified server identity, owner-only profile access,
RLS, grants, and existing Auth rules.

## C. Account-center information architecture

Use existing Elumi360 UI components and language conventions. The account
center must read as an account center, not an isolated engineering form:

`账户 → 个人资料 | 账户安全`

Use an Account shell where appropriate, with clear title hierarchy, form
cards, helper text, button hierarchy, validation, loading/empty/error/success
states, and responsive behavior. Provider-specific business information is
owned only by Provider management. Account navigation must expose logout and
an understandable route to Provider Workspace.

## D. Authenticated “服务机构入口” routing

Anonymous `/for-providers` remains a Provider marketing/entry experience with
Login/Start actions. Authenticated users must not be presented with Login or
Register as the principal action. The principal action enters Provider
Workspace and is resolved using server-authorized manageable Providers:

1. a valid most-recent manageable Provider context opens that Provider
   Dashboard;
2. exactly one manageable Provider opens that Provider Dashboard;
3. multiple manageable Providers open the account-level Provider Workspace /
   Provider chooser; and
4. zero manageable Providers open the zero-Provider Provider Workspace with
   Create, Claim, and Applications actions.

The most-recent Provider may be persisted only as a server-validated hint or
canonical account fact. Client route IDs, query parameters, local storage,
cookies, or other client state must never grant authorization. Pending,
needs-information, and rejected Claims are never manageable Provider
contexts.

## E–F. Provider Workspace shell and tree navigation

Authenticated `/provider` always renders the account-level Provider Workspace
shell, including when manageable Provider count is zero. Provider count must
not determine shell existence.

Desktop uses a persistent left sidebar; mobile uses the existing accessible
drawer/navigation pattern. Account-level actions are equivalent to:

`服务机构工作区 → 我的服务机构 · 创建服务机构 · 认领服务机构 · 认领申请 · 账户`

When a genuinely manageable Provider is selected, the same shell expands to
Provider-specific navigation using actual repository routes:

`<Provider Name> → 概览 → 机构/机构资料/地点 → 课程/课程/开课计划 → 运营/日程/容量与名额 → 查看公开页面`

Use the existing route architecture and terminology; do not expose pending
Claims as management contexts and do not recreate the former giant combined
Provider page.

## G–J. Coherent shells and route architecture

Audit authenticated equivalents of `/provider`, `/provider/create`, Provider
claim/search, claim submission/detail/Needs Information, `/account/profile`,
and managed Provider modules. Authenticated workflows must not randomly switch
among public marketing headers, standalone forms, Provider shells, and
unrelated account styles. Account-to-Provider and Provider-to-account
navigation must be explicit and understandable.

Inspect old hash navigation (`#locations`, `#programs`, `#sessions`,
`#occurrences`, `#inventory`). If independent route segments are repository
truth, Sidebar must use those routes and stale no-op hash links must be
removed. Do not reintroduce a combined page solely for compatibility.

### Blocking sidebar diagnosis

On the authoritative runtime, diagnose each visible item: 概览, 机构资料,
地点, 课程, 开课计划, 日程, 容量与名额, and 查看公开页面. Record actual
rendered href, Link component, click handler, `preventDefault`, overlays and
pointer behavior, router transition, network activity, server render,
authorization, redirect, hydration/runtime errors, loading boundary, and
query completion. Determine the exact root cause of the reported
non-responsive behavior; do not treat prior TASK-051 test names as proof.

## H–I. Real navigation acceptance

Presence assertions are insufficient. Deterministic Playwright coverage must
locate the visible UI control, click it, assert route/context transition,
assert a target heading or semantic landmark, wait for SUCCESS, EMPTY, or
recoverable ERROR, and prove no indefinite pending state for every required
item listed above. Exercise this on the authoritative current runtime.

## K–L. Create/portfolio invariant and navigation connection

From a fresh deterministic authenticated account, re-test Create Provider →
success → Provider Workspace. Verify repository truth for the Provider row,
canonical creator relationship/membership, Provider status, portfolio query,
RLS, and redirect. A legitimately manageable created Provider must appear
immediately. If lifecycle intentionally creates another state, show that real
state and next action rather than falsely claiming no managed Providers. Do
not create a second ownership system.

Provider Workspace “账户” opens the account center. Account Center provides a
clear route back to Provider Workspace both after Provider-origin navigation
and through normal product navigation; a tiny return link alone is
insufficient.

## M. Visual product quality

Within existing Provider scope, normalize left navigation, title hierarchy,
form cards, helper text, button hierarchy, spacing, selected states, account
forms, empty states, existing upload/select controls, and responsive behavior.
Reuse the current Elumi360 design language and components; do not introduce a
new design system or unrelated visual redesign.

## N. Required authenticated host acceptance matrix

Real browser evidence must cover: zero-Provider shell; one-Provider shell;
clicking every Provider sidebar item; Create Provider and portfolio/state;
Claim and Claim detail; authenticated `/for-providers`; exactly-one direct
dashboard; multiple-Provider chooser/portfolio; account profile and Security
navigation; mobile Provider navigation; unauthorized Provider direct URL;
and browser back/forward across Provider modules.

## O. Worker B Cycle 1 reviewer requirement

Worker B must explicitly inspect real host behavior—not only source diff or
test names—for authoritative port/runtime, zero-Provider shell, sidebar
clicks, creation-to-portfolio, authenticated Provider entry, account profile,
one-Provider direct dashboard, multi-Provider behavior, desktop, and mobile.
Host/browser evidence is a required acceptance artifact.

## P. Automated regression coverage

Add deterministic regressions that fail if zero Providers hide the account
sidebar; authenticated `/for-providers` shows Login as primary state; a
sidebar item exists but does not navigate; creation succeeds without a
canonical portfolio relationship; exactly one manageable Provider fails to
enter its dashboard; required account fields disappear; or Provider A can
access Provider B.

## Q. Documentation

Update `docs/PROVIDER_PORTAL_UX.md` to make explicit: account-level shell
independence from Provider count; authenticated entry routing; zero/one/
multiple destination behavior; Provider tree navigation; account-profile vs
Provider-profile boundary; and real click-navigation/settlement acceptance.

## Acceptance criteria

- AC053-01–05: Runtime Truth Gate, authoritative current runtime, defect
  reproduction, shell/route audit, and exact sidebar root-cause evidence are
  complete.
- AC053-06–10: zero/one/multiple Provider entry routing, authenticated
  `/for-providers`, zero-Provider shell, server-authorized context, and
  account↔Provider navigation are correct.
- AC053-11–14: Provider tree navigation uses actual independent routes;
  Claims remain non-manageable; all required modules settle to
  SUCCESS/EMPTY/recoverable ERROR; stale hash navigation is not active.
- AC053-15–17: Create→portfolio invariant, Provider A/B authorization, and
  Claim/create/detail flows remain correct and coherent.
- AC053-18: Account profile is more than a single display-name field and
  implements the approved minimal account-profile contract.
- AC053-19: Account business/profile boundaries are preserved; Provider data
  is not duplicated into personal account profile.
- AC053-20: Authenticated Provider entry resolves to the appropriate
  workspace/dashboard instead of requesting authentication again.
- AC053-21: Exactly one manageable Provider reaches its Provider Dashboard
  unless a current canonical UX constraint requires a portfolio step, which
  must be evidenced.
- AC053-22: Every visible Provider sidebar management item is proven
  clickable through real browser interaction.
- AC053-23: Every clicked module reaches SUCCESS, EMPTY, or recoverable ERROR
  without indefinite pending state.
- AC053-24: Stale hash navigation does not remain the active Provider
  management mechanism where independent routes are repository truth.
- AC053-25: Acceptance runtime is proven to reflect the current TASK-053
  candidate.
- AC053-26–30: desktop/mobile visual cohesion, deterministic regression
  coverage, documentation, full PRE_REVIEW_GATE, and Worker B real-host
  exhaustive review/APPROVE pass.

## Definition of done

All binding sections and AC053-01–30 pass with candidate-bound repository,
browser, runtime, security, and documentation evidence; any required profile
migration follows the canonical DB flow; PRE_REVIEW_GATE passes; Worker B
Cycle 1 explicitly reviews the real host and approves; closure commit/tag and
PROJECT_STATE update are complete; and automation stops before TASK-054.

## Out of scope

CRM, Leads, Trial, Booking, Registration, Enrollment, Attendance, Payments,
Billing, messaging, staff/team redesign, AI Provider Copilot, new ownership or
role systems, new upload subsystems, broad master-data/design-system work,
TASK-054+, and unrelated product redesign.

## Automation contract

Current Governance v2 remains binding: Controller is sole authority; Worker A
is Developer/Fixer; Worker B is Independent Reviewer/Closer; baseline,
candidate, evidence, and verdict are fingerprint-bound; PRE_REVIEW_GATE
precedes review; routine local self-healing is enabled; normal review budget
is four cycles; review Cycle 1 is exhaustive; closure requires explicit
Reviewer `APPROVE`; and the wave stop boundary is before TASK-054.
