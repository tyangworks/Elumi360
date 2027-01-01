# Elumi360 Project State

## REL-37 · 考勤复核、成长档案与家校沟通

REL-37 更新 /provider/teaching 和 /provider/campus 的统一点名、工作筛选和考勤复核，以及 /account/family 的成长档案与双向回复。回归进度见 reports/TEST_REPORT.md。

## REL-36 · 统一点名、连续停课和课后回执

REL-36 的统一点名入口位于 /provider/teaching 及 /provider/campus，家长进度和确认位于 /account/family#progress。详细证据见 reports/TEST_REPORT.md。

## REL-35 · 再次停课、分权签到和实际截止时间

REL-35 已加入跨班二次停课衔接、目标校区和实际教师签到、申请截止清理与本页批量提醒。工作流脚本为 scripts/test-controls-journey.mjs，后续压力与权限脚本见测试报告。

## REL-34 · 跨校区补课、批量审批和通知分页

REL-34 已加入跨校区等时长补课、批量审批和站内催办。详见 reports/TEST_REPORT.md 和 tasks/KNOWN_ISSUES.md。

## REL-33 · 审批、补课选择与家庭回执

REL-33 基于 0138c22，/provider/campus 提供机构审批中心，/account/notifications 提供授权和回执，/account/family#claims 可在预约流水面板选补课。外部消息和支付保持原状态。

## REL-32 · 调账审批、档案合并与停课补课

REL-32 基于 5d76465，机构校区工作台新增复核、合并、停课顺延、候补宽限期，家庭预约面板可确认保留席位。管理范围为已导入的校区名册，线上付费订单流程未改动。

## REL-31 · 预约、候补和课时对账

REL-31 从 251a216 接续。/account/family 的机构记录支持家庭预约管理和流水。/provider/campus 可设名额、处理同课程逐节转班、免费未点名重复记录及对账。仅限已核验归属，继续暂停支付开发。

## REL-30 · 家庭共享与预约承接

REL-30 基于 335ee62。共同监护人入口在 `/account/family#guardians`，机构在 `/provider/campus` 的学员展开区查询线上报名、本班历史和跨校区原班考勤。保留原预约转班与自动改约分开处理，目前未实现自动改约。

## REL-29 · 导入学员认领与多班课时

基于 d67d5d0 扩展校区名册，支持已验证家长认领、并行报名、按班记账及同课程跨校区转班。机构导入余额与线上订单仍分别展示和记账。

## REL-26/28 · 名册与校区管理

机构负责人在机构导航进入校区学员与报表，校区负责人从教师工作台进入 `/provider/campus`。导入记录及平台报名分开，按选择的班级查询。工作台从 campus_summary 获取导入学员单列指标。

## REL-27 · 机构经营与每日工作台

机构在 `/provider?provider=<机构ID>` 查看工作台与驾驶舱，选择月份与校区。咨询待办跳转到学员中心对应筛选，教师待考勤可定位到课次，负责人能更正出勤。REL-26 保留为分页与压测工作。

## REL-25 · 学员档案与招生运营

学员中心可按分配、客户标签和跟进日期筛选，按孩子查看反馈、改期状态、课时包和续包记录。运营面板提供累计数据。家长在家庭档案执行试听改期，机构通过学员档案进入对应课时包。内测沿用人工续包。

## REL-24 · 学员与招生

机构导航新增“学员与招生”，负责人可配置续费提醒。`scripts/test-merchant-journey.mjs` 调用 `scripts/test-admissions-journey.mjs`，仅在隔离数据库运行。线上测试环境不写入合成学员。

## REL-23 · 预约规则与课时包管理

基于 5c728dd。机构负责人从机构工作台的教师排班与签到页设置预约规则、管理已有课时包。家庭档案的课时区显示生效状态、东部时间到期日、变更记录和余额。手工续包不处理收款。

## REL-22 · 课程定价、课时与分类

基于 c3f3e03，报名按课程默认价格和班次覆盖价格处理。家庭档案和机构教学管理展示课时。管理员可在 /admin/taxonomy 维护机构类型与服务大类。测试站首位管理员已按负责人指定账号配置，不在项目内保存邮箱或凭证。

## REL-21 · 多孩报名与学习记录

在 REL-20 教师管理基础上，家庭档案展示孩子课表、签到和反馈。机构排班页审批学员请假，教师课表提供已签到学员反馈。单次免费补课及转班采用同课程可用课次。

## REL-20 · 教师排班、请假与签到

基于 7c0f0ab。机构在已有课次上设置班次主讲或单次教师，教师从个人课表请假。机构处理代课、调课与签到，家庭在站内收到变更。迁移及独立测试见 TEST_REPORT。

## REL-19 · 校区、教师与团队权限

机构资料可从已启用校区补空白城市和省份，建档支持双向补空及网站协议补全。场地支持名称、城市、地址和邮编检索。课程选择适用校区，班次和课次带入唯一可选校区。负责人创建私密邀请链接，教师使用 /provider/teaching，员工沿用机构工作台。

## REL-18 · 商家入驻、多机构与地址

家长资料、机构建档和场地维护支持手工、浏览器地址填充与主动定位建议。机构工作台显示建档、场地、启用、课程发布、班次发布清单，认领展示状态与下一步。多机构切换通过隔离账号验证。

## REL-17 · 家长与机构工作空间分离

自 06d7e8d 后，机构注册、登录、搜索认领、补件和查询审核进度归入 `/provider`。家庭导航移除认领。下文涉及 `/account/provider-claims` 的记录仅用于追溯。

## 2026-12-26 自主开发交接

REL-14 工作树已增加佣金后台及第 55 份迁移。全量 287 项测试通过，隔离 SQL 断言已回滚。线上尚未应用此变更。管理员浏览器及 Stripe 沙箱验收仍待完成。

当前工作树基于 1c5d9ee，未提交、未部署。以 [当前迭代](../tasks/CURRENT_SPRINT.md) 和 [测试报告](../reports/TEST_REPORT.md) 最新批次为准。REL-01、03、07、09、14 已有部分修改，尚未满足完整放行标准。以下历史 TASK 记录保留原验收语境。

Current phase: Phase 00 — Public Alpha

Repository root: `C:\Elumi360`

## Approved tasks

- TASK-001 Repository Foundation — `7ad7664`, `task-001-complete`
- TASK-002 Environment Configuration — `cc1e0b7`, `task-002-complete`
- TASK-003 Supabase Foundation — `d606792`, `task-003-complete`
- TASK-004 Authentication Foundation — `d1607b2`, `task-004-complete`
- TASK-005 Profiles Foundation — `4854e36`, `task-005-complete`
- TASK-006 Role Framework — `6728265`, `task-006-complete`
- TASK-007 UI System Foundation — `8fcc895`, `task-007-complete`
- TASK-008 Internationalization Foundation — `4c8fb70`, `task-008-complete`
- TASK-009 Provider Foundation — `fde6e37`, `task-009-complete`
- TASK-010 Provider Membership Foundation — `89ab09f`, `task-010-complete`
- TASK-011 Provider Import Foundation — `228c66c`, `task-011-complete`
- TASK-016 Provider Catalog & Ingestion Foundation — `422ed04`, `task-016-complete`
- TASK-017 Provider Search & Discovery — `9132944`, `task-017-complete`
- TASK-018 Public Experience & Bilingual UX — `c24c098`, `task-018-complete`
- TASK-019 Authentication, Claim & Admin Experience — `77c1416`, `task-019-complete`
- TASK-020 Public Alpha Release Candidate — `2d68d4d`, `task-020-complete`
- TASK-022 Provider Profile & Catalog Completeness — `aeb3844`, `task-022-complete`
- TASK-023 Admin Console & Provider Management — `a0c988d`, `task-023-complete`
- TASK-024 Provider Import / Export Workbench & Data Quality — `6570b16`, `task-024-complete`
- TASK-025 Provider Governance, Audit & Operational Safety — `6802f56`, `task-025-complete`
- TASK-026 Public Alpha Product & Operations Hardening — `f0e75a8`, `task-026-complete`
- TASK-027 Marketplace Taxonomy & Classification — `7a51690`, `task-027-complete`
- TASK-029 Public Marketplace IA — `ceba9f3`, `task-029-complete`
- TASK-035 Public Experience & Admin Navigation — `aec27bd`, `task-035-complete`
- TASK-036 Admin Console Shell & Operations UX — `350bc40`, `task-036-complete`
- TASK-037 Provider Data Completeness & Canonical Intake Contract — `f41fcc6`, `task-037-complete`
- TASK-038 Provider Import Workbench & Automated Mapping — `2bbe37a`, `task-038-complete`
- TASK-039 Taxonomy Governance UX & Identifier Automation — `8891869`, `task-039-complete`
- TASK-040 Provider Portal Shell & Account Entry — `3d687c9`, `task-040-complete`
- TASK-041 Provider Onboarding, Create & Claim Activation — `7a4e445`, `task-041-complete`
- TASK-042 Provider Profile & Location Management — `d034dc2`, `task-042-complete`
- TASK-043 Program & Session Management — `4ef56d3`, `task-043-complete`
- TASK-044 Occurrence, Capacity & Publishing Operations — `25ec6fa`, `task-044-complete`
- TASK-045 Provider Account Workspace & Multi-Provider Portfolio — `a1e9f47`, `task-045-complete`
- TASK-046 Provider Create & Claim Submission — `1d49a3f`, `task-046-complete`

Canonical future-task roadmap: [`specs/MASTER_TASK_INDEX.md`](../specs/MASTER_TASK_INDEX.md)

TASK-015 is COMPLETE. Independent Reviewer: APPROVE. Validation: PASS.
TASK-016 is COMPLETE. Implementation commit: `422ed04`; tag:
`task-016-complete`. Independent Reviewer: APPROVE. Validation: PASS.
TASK-017 is COMPLETE. Implementation commit: `9132944`; tag:
`task-017-complete`. Independent Reviewer: APPROVE. Validation: PASS.
TASK-018 is COMPLETE. Implementation commit: `c24c098`; tag:
`task-018-complete`. Independent Reviewer: APPROVE. Validation: PASS.
TASK-019 is COMPLETE. TASK-020 is COMPLETE. Public Alpha is complete.
TASK-021 is COMPLETE. Implementation commit:
`2e915c555be2123e337bb586c65cebcb6f683dd3`; tag: `task-021-complete`.
Independent Reviewer: APPROVE. Validation: PASS. Prototype UX patterns are
integrated into the production architecture while Supabase, RLS, verified
Auth, Provider search, claims, and admin authorization boundaries remain
authoritative. HUMAN DEMO ACCEPTANCE REQUIRED. This state does not declare
EXTERNAL DEMO READY.
TASK-022 is COMPLETE. Implementation commit: `aeb3844b4c718f9e9a102f51489f1ad0640bbbdb`; tag: `task-022-complete`.
Independent Reviewer: APPROVE. Validation: REPOSITORY-VERIFIED repository gates
and credential-free E2E; HOST-VERIFIED migration reset, database lint, generated
types, and Provider/import RLS regressions. The canonical Provider public profile
now flows through normalization, ingestion, typed reads, deterministic EN/ZH
search, compact cards, and fuller detail pages with safe public contact/media/
social fields. Private Auth, claim, membership, import payload, and provenance
boundaries remain intact. Next task: TASK-023.
TASK-023 is COMPLETE. Implementation commit: `a0c988dff4d7568afafdff7428c0012f803e7bb7`; tag: `task-023-complete`.
Independent Reviewer: APPROVE. Validation: REPOSITORY-VERIFIED repository
gates and credential-free E2E; HOST-VERIFIED migration reset, database lint,
generated types, Provider/import RLS regressions, and authenticated admin E2E.
The Provider-level Admin Console now supports canonical Provider browse/search/
filter/sort/pagination, create/edit, safe lifecycle confirmation, optimistic
concurrency, and preserved claims/operations workflows. Admin authorization is
database-owned and server-derived; no private Auth, claim, membership, or raw
import data is exposed. Next task: TASK-024.
TASK-024 is COMPLETE. Implementation commit: `6570b16`; tag: `task-024-complete`.
TASK-037 is COMPLETE. Implementation commit: `f41fcc6`; tag:
`task-037-complete`. Independent Reviewer: APPROVE. Validation:
REPOSITORY-VERIFIED targeted normalization/server regression tests and the
candidate-bound TASK-037 evidence; HOST-VERIFIED evidence is recorded in the
approved validation document. Provider intake now preserves exported Location
IDs through the ownership-checking upsert, supports deterministic server-side
source identities, and remains within the Provider/Location contract scope.
Next task: TASK-038 Provider Import Workbench & Automated Mapping.
TASK-038 is COMPLETE. Implementation commit: `2bbe37a`; tag:
`task-038-complete`. Independent Reviewer: APPROVE after three full review
cycles. Validation: REPOSITORY-VERIFIED targeted mapping/CSV/action tests and
candidate-bound repository evidence; HOST-VERIFIED authenticated admin upload,
mapping, preview, commit, denial, mobile/language, and browser regression
evidence recorded in the TASK-038 validation document. The operator-facing
CSV workbench now provides bounded upload/drop, high-confidence mapping with
explicit decisions, filterable data quality, trusted commit/audit, provenance
history, and Provider routing without later-domain scope. Next task: TASK-039
Taxonomy Governance UX & Identifier Automation.
TASK-039 is COMPLETE. Implementation commit: `8891869`; tag:
`task-039-complete`. Independent Reviewer: APPROVE. Validation:
REPOSITORY-VERIFIED taxonomy identifier/input-boundary/unit/format/lint/
typecheck/build evidence; HOST-VERIFIED local database reset, schema lint,
generated types, taxonomy RLS/public discovery, authenticated admin taxonomy
creation/alias/rename/merge, Chinese/mobile navigation, and browser regression
evidence recorded in the TASK-039 validation document. The existing taxonomy
domain now has operator-first governance UX, server-generated stable
identifiers, human-target aliases, protected lifecycle operations, and no
TASK-040 scope. Automation is STOPPED before TASK-040.
Independent Reviewer: APPROVE, including the authorized manual hotfix review.
Validation: REPOSITORY-VERIFIED targeted import/workbench tests and TypeScript
typecheck; HOST-VERIFIED developer evidence for migration reset, database lint,
generated types, Provider-import/Admin-operations RLS, and authenticated admin
E2E. The Provider-level import/export workbench now provides bounded UTF-8
preview-first import, explicit partial-failure and retry outcomes, authoritative
idempotency, safe source provenance, operational CSV export, and data-quality
views without exposing private Auth, claimant, raw-payload, or secret data.
Next task: TASK-025.

TASK-025 is COMPLETE. Implementation commit: `6802f56`; tag:
`task-025-complete`. Independent Reviewer: APPROVE. Validation:
REPOSITORY-VERIFIED targeted Vitest coverage, TypeScript typecheck, and diff
validation; HOST-VERIFIED evidence remains required for migration reset,
database lint, generated types, RLS regressions, and authenticated admin E2E.
The Provider-level governance layer now records redacted, server-attributed
admin/provider/import/export/claim events with append-oriented storage,
least-privilege access, searchable bilingual audit history, and localized
recovery guidance. No Auth users, claimant evidence, raw payloads, secrets, or
later product domains are exposed. Next task: TASK-026.

TASK-026 is COMPLETE. Implementation commit: `f0e75a8`; tag:
`task-026-complete`. Independent Reviewer: APPROVE. Validation:
REPOSITORY-VERIFIED targeted environment/auth tests, TypeScript typecheck,
lint, and diff validation; HOST-VERIFIED evidence remains required for the
authoritative Windows migration, RLS, and authenticated E2E gates; hosted OAuth
configuration remains UNVERIFIED. Public Alpha readiness now keeps Google
OAuth disabled unless explicitly enabled through the typed server environment
boundary, while preserving email/password Auth, safe redirects, Provider-only
scope, and the existing security and authorization boundaries. TASK-027 is
COMPLETE. Implementation commit: `7a51690`; tag: `task-027-complete`.
Independent Reviewer: APPROVE. Validation: REPOSITORY-VERIFIED repository
gates and HOST-VERIFIED local migration, RLS, concurrency, and authenticated /
anonymous E2E evidence recorded in `docs/TASK-027_VALIDATION.md`. The next
authorized task is TASK-028. The dependency chain remains TASK-028 → TASK-029
→ TASK-030 → TASK-031. The controller must stop before TASK-032.

TASK-028 is COMPLETE. Implementation commit: `9ee1646`; tag:
`task-028-complete`. Independent Reviewer: APPROVE. Validation:
REPOSITORY-VERIFIED repository gates and HOST-VERIFIED migration reset,
database lint, generated types, Provider portal/membership/claim/taxonomy RLS
and concurrency suites, and focused credentialed Provider/Admin E2E recorded in
`docs/TASK-028_VALIDATION.md`. Provider owners and staff now use relational,
database-owned authorization for Provider creation, contextual claims,
membership inspection, profile management, draft preview, and canonical
taxonomy assignment. Verified Auth identity, active-only public reads, claim
history, Admin approval, optimistic concurrency, localized pending/error
states, and private membership/claim boundaries remain authoritative. The next
authorized task is TASK-029. The controller must stop before TASK-032.

TASK-029 is COMPLETE. Implementation commit: `ceba9f3`; tag:
`task-029-complete`. Independent Reviewer: APPROVE through the authorized
mechanical-verification/controller-repair path; no Review Cycle 5 was created.
Validation: REPOSITORY-VERIFIED format gate, deterministic pre-review gate,
worktree safety, and controller mechanical-verification regression cases A-F.
The public Marketplace IA now provides truthful Provider/category discovery
surfaces with typed discovery boundaries, localized loading/error states, and
responsive accessible navigation without introducing Location, Program,
Session, or other later-domain functionality. The controller cleared the
TASK-029 mechanical state and advanced to TASK-030 in its initial
Developer-ready state. TASK-032 remains blocked.

## Current automation handoff

- TASK-029 remains CLOSED; `ceba9f3`, `task-029-complete`, and closure state
  commit `4657030` are immutable history.
- TASK-030 is COMPLETE. Implementation commit: `dad95e5`; tag:
  `task-030-complete`. Independent Reviewer: APPROVE after three normal
  review cycles. Validation: REPOSITORY-VERIFIED repository gates and
  HOST-VERIFIED local Location/RLS/audit/concurrency evidence recorded in
  `docs/TASK-030_VALIDATION.md`. The real Location domain is distinct from
  Provider contact address, with database-owned lifecycle, authorization,
  audit, public projection, localized management, and truthful failure states.
- TASK-031 is COMPLETE. Implementation commit: `6d0ab8a`; tag:
  `task-031-complete`. Independent Reviewer: APPROVE. Validation:
  REPOSITORY-VERIFIED repository gates and HOST-VERIFIED Program/RLS evidence
  recorded in `docs/TASK-031_VALIDATION.md`. The Program foundation preserves
  Provider, Location, taxonomy, discovery, authorization, lifecycle, audit,
  bilingual, accessibility, and truthful public boundaries.
- TASK-032 is COMPLETE. Implementation commit: `f66c80e`; tag:
  `task-032-complete`. Independent Reviewer: APPROVE after three review
  cycles. Validation: REPOSITORY-VERIFIED repository gates and the
  candidate-bound TASK-032 validation record in `docs/TASK-032_VALIDATION.md`.
  The Session foundation preserves bounded recurrence, Program ownership,
  Provider membership authorization, active-category public visibility,
  optimistic concurrency, audit outcomes, and the Occurrence/Inventory scope
  boundary.
- TASK-033 is COMPLETE. Implementation commit: `0eda423`; tag:
  `task-033-complete`. Independent Reviewer approval was preserved through one
  authorized task-scoped manual recovery verification after the normal 4/4
  review budget was exhausted. The Occurrence foundation preserves explicit
  timezone/DST validation across manual and generated paths, bounded and
  idempotent expansion, Provider/Admin authorization, RLS, audit outcomes,
  public projection boundaries, and the Session/Occurrence scope boundary.
- TASK-034 is COMPLETE. Implementation commit: `c1f2c50`; tag:
  `task-034-complete`. Independent Reviewer: APPROVE at the initial review
  cycle. Validation: REPOSITORY-VERIFIED inventory bounds, RLS, audit,
  transactional concurrency, public availability, repository gates, and the
  candidate-bound TASK-034 validation record. Inventory remains limited to
  persisted capacity/count foundations; booking, registration, payment,
  attendance, and later TASK-035 functionality remain out of scope.
- TASK-035 is COMPLETE. Implementation commit: `aec27bd`; tag:
  `task-035-complete`. Independent Reviewer: APPROVE after two review cycles.
  Validation: REPOSITORY-VERIFIED repository gates, homepage discovery and
  category error-state regressions, localized Admin loading/error boundaries,
  and candidate-bound TASK-035 evidence. The consolidated public Marketplace
  and Admin experience preserves existing discovery, Provider, Claim,
  taxonomy, import/export, governance, audit, Location, Program, Session,
  Occurrence, and Inventory capabilities without adding a business domain.
- TASK-036 is COMPLETE. Implementation commit: `350bc40`; tag:
  `task-036-complete`. Independent Reviewer: APPROVE after two review cycles.
  Validation: REPOSITORY-VERIFIED Admin shell/navigation regression coverage,
  localized operator states, TypeScript/lint/format/test gates, and the
  candidate-bound TASK-036 validation record. The persistent Admin sidebar,
  operations dashboard, responsive drawer, active hash targets, View Site,
  account, locale, existing destination reachability, and server-authorized
  boundaries are preserved without business schema or domain changes.
- Automation Governance v2 is active at `docs/AUTOMATION_GOVERNANCE.md`.
- Routine Local Environment Self-Healing is active and inherited by future
  tasks by default; bounded recovery consumes zero Independent Review cycles.
- PRE_REVIEW_GATE, candidate fingerprints, candidate-bound evidence, and the
  approved-candidate closure lock are controller requirements.
- TASK-032 through TASK-036 are complete history with four normal review
  cycles available per task. TASK-036 is the completed Admin Console Shell &
  Operations UX task.
- TASK-036 through TASK-053 are complete history. TASK-054 through TASK-058
  are the current authorized Provider product quality reset wave, with all
  five canonical specifications persisted before activation. The controller
  advances one task at a time from fresh post-closure baselines and stops
  before TASK-059. TASK-059 and later remain unauthorized.

## Technical baseline

Elumi360 is a modular monolith using Next.js 16 App Router, React, strict
TypeScript, Tailwind CSS, shadcn/ui, npm, Vitest, React Testing Library, and
Playwright. Server Components remain the default.

Supabase is accessed through typed `@supabase/ssr` browser/server factories
with public URL and publishable-key configuration. Local development uses the
reduced Supabase service profile on the 8 GB Windows host, with Podman through
WSL as the Docker-compatible runtime. No service-role, secret, or admin client
is part of the application.

## Authentication and Profiles

TASK-004 uses email/password Auth, request-scoped SSR cookies, Next.js root
`proxy.ts`, safe internal redirects, and `auth.getClaims()` for trusted server
identity. `/account` and descendants are protected independently of Proxy.

TASK-005 adds private owner-only `public.profiles`, keyed by the Auth UUID,
with optional `display_name` and database-maintained timestamps. A trigger
creates profiles for new Auth users and the migration backfills existing users.
RLS and least-privilege grants allow authenticated users to read their own row
and update only `display_name`. Email remains Auth-owned.

TASK-006 adds platform-global roles only through the `public.platform_role` enum
and `public.platform_role_assignments`. The initial and only role is `admin`.
Authenticated users have owner-only SELECT access and no assignment mutation
access. `public.has_platform_role(...)` is `SECURITY INVOKER`, and
`auth.getClaims()` remains the trusted server identity boundary. There is no
service-role/admin application client, parent/provider/family/organization
membership modeling, permission framework, or JWT/Auth Hook role authority.

## Database workflow

Schema changes use descriptive Supabase migrations. Local validation is:

```text
npm run supabase:start
npm run supabase:status
npm run db:reset
npm run db:lint
npm run db:types
```

Generated database types come from the local schema and are never hand-edited.
RLS integration and Auth/Profile browser E2E are separate local workflows.

## Validation and delivery workflow

Repository gates are `npm run format:check`, `npm run lint`,
`npm run typecheck`, `npm test`, and `npm run build`. Default E2E remains
credential-free; Supabase-backed Auth/Profile E2E requires the authoritative
local host runtime.

Each task follows Developer implementation and repository gates, authoritative
Windows host validation, Independent Reviewer approval, then commit and tag.
The TASK-005 Reviewer LOW follow-up is to explicitly test attempted immutable
`id` and `updated_at` updates in a future validation pass.

The authoritative Windows host uses Podman/WSL, IPv4 localhost checks, and the
reduced Supabase profile; the agent sandbox may not have access to that runtime.
Host-only results must remain distinguished from repository-verified results.

TASK-007 is COMPLETE. Implementation commit: `8fcc895`; tag: `task-007-complete`.
Independent Reviewer: APPROVE. Validation: PASS. The application now has a
shared responsive AppShell, semantic design tokens, reusable UI primitives,
accessible status/loading/error patterns, and consistent public/authenticated
route composition while preserving existing auth, profile, and authorization
boundaries.

TASK-008 is COMPLETE. Implementation commit: `4c8fb70`; tag:
`task-008-complete`. Independent Reviewer: APPROVE. Validation: PASS. The
application now has typed English/French resources, deterministic locale
resolution, safe accessible switching, server/client translation boundaries,
Intl formatting helpers, and localized metadata/document language without
changing route, auth, profile, or authorization behavior.

TASK-009 is COMPLETE. Implementation commit: `fde6e37`; tag:
`task-009-complete`. Independent Reviewer: APPROVE. Validation: PASS. The
database now owns the owner-independent Provider identity, normalized slug and
name constraints, active/inactive lifecycle, active-only public RLS visibility,
and least-privilege grants; the typed server read remains isolated under the
Provider module boundary.

TASK-010 is COMPLETE. Implementation commit: `89ab09f`; tag:
`task-010-complete`. Independent Reviewer: APPROVE. Validation: PASS. Provider
membership is now a private, Provider-scoped authorization boundary with
composite identity, owner/staff lifecycle constraints, active-owner
uniqueness, cascading integrity, least-privilege RLS, and verified-identity
server helpers. No membership management, claim workflow, platform-role
change, or later Public Alpha functionality was implemented.

TASK-011 is COMPLETE. Implementation commit: `228c66c`; tag:
`task-011-complete`. Independent Reviewer: APPROVE. Validation: PASS. The
database now provides private provider-import batches and records with
provenance, canonical validation, idempotent source/slug deduplication,
inactive imported Providers, and admin-only security-definer ingestion. Raw
payloads remain private and no crawler, queue, publication, claim, directory,
or admin operations workflow was added. Next: TASK-012 Public Provider
Directory.

TASK-016 is COMPLETE. The Provider catalog now includes bounded optional
description, category, locality, and HTTP(S) website fields with active-only
public reads. The admin ingestion boundary preserves private raw payload and
provenance, retains invalid and duplicate candidates, never publishes on
import, and uses database-side validation plus conflict-safe replay handling
for deterministic source/run/record idempotency. Generated types,
normalization, RLS, malformed-input, concurrent-replay, publication, and
security regressions passed. No Location, Program, Session, or other later
product domain was introduced. Next: TASK-017 Provider Search & Discovery.

TASK-017 is COMPLETE. Public Provider search now uses a SECURITY INVOKER,
RLS-respecting database function over active canonical fields with bounded
query/filter/page inputs, literal wildcard handling, explicit relevance bands,
field-completeness weighting, deterministic name/slug/id tie-breakers, and
page-size-plus-one pagination. The typed Provider boundary and route preserve
safe filters and stable navigation without exposing import, claim, membership,
or admin data. Repository, migration, RLS, build, and credential-free E2E
validation passed. No visual/bilingual redesign or later product domain was
introduced. Next: TASK-018 Public Experience & Bilingual UX.

TASK-018 is COMPLETE and LOCAL DEMO-SAFE. The public homepage, bilingual
English/Simplified Chinese shell, directory filters/cards, Provider detail
pages, claim entry points, responsive navigation, localized metadata and
states, and accessible public journey are implemented without schema or
authorization changes. Canonical active Provider data remains the sole public
source; imports, provenance, claims, memberships, and admin data remain
private. Repository gates and 12 credential-free Playwright tests passed; the
local Provider RLS regression was UNVERIFIED because the local Supabase API
runtime exited without diagnostics. No later product domain was introduced.
Next: TASK-019 Authentication, Claim & Admin Experience.

TASK-019 is COMPLETE. Implementation commit: `77c1416`; tag:
`task-019-complete`. Independent Reviewer: APPROVE. Validation: PASS. The
application now provides server-mediated Google OAuth with safe internal
callbacks, preserved email/password sign-in, complete recovery request and
password-update UX, database-owned Pending/Approved/Rejected claim history,
authorized-admin navigation that fails closed without blocking account pages,
and protected import publication and claim review operations. SSR callback
redirects preserve Supabase cookies, raw Auth errors and secrets remain
undisclosed, and no generic RBAC or later product domain was introduced.
Next task: TASK-020 is NOT STARTED.

TASK-020 is COMPLETE — PUBLIC ALPHA RELEASE CANDIDATE. Implementation
commit: `2d68d4d`; tag: `task-020-complete`. Independent Reviewer: APPROVE.
Validation: PASS. The release candidate now has deterministic fictional
Provider fixtures across categories and localities, a private pending import
fixture linked to an inactive Provider, representative stable English and
Simplified Chinese search coverage, and updated public-alpha readiness
evidence. Existing canonical search/relevance, safe redirects, SSR Auth,
claim status, admin publication/review, RLS, and privacy boundaries remain
authoritative. No later product domain, hosted mutation, secret, or TASK-021
work was introduced. Next task: NOT STARTED; automation stops before TASK-021.

TASK-012 — Public Provider Directory is COMPLETE. Implementation commit:
`af82cc6f00d80089c5f54e988a79663308d1971b`; tag: `task-012-complete`.
Independent Reviewer: APPROVE. Validation: PASS. Repository-verified and
host-verified status is recorded by the approved validation evidence. The
public Provider directory and active Provider detail pages are available;
only publishable/active Provider data is exposed. Search and pagination input
are safely normalized and bounded, repeated query parameters cannot crash the
public route, and Provider-specific not-found/error behavior remains distinct
and route-scoped while generic application 404 behavior remains generic. Raw
or private import data is not exposed, no elevated/service-role application
client was introduced, and no Provider Claim workflow was implemented.

TASK-013 — Provider Claim Workflow is COMPLETE. Implementation commit:
`ca5f99d59446df72047eef2a94164dda69a0355d`; tag: `task-013-complete`.
Independent Reviewer: APPROVE. Validation: PASS. The application now provides
an authenticated, verified-identity claim submission boundary for active public
Providers, private claimant-scoped pending requests, active-Provider RLS and
least-privilege grants, duplicate-safe submission, localized feedback, and a
protected pending-claims view. Claims do not create memberships or grant
Provider access; TASK-014 owns review and approval operations.

TASK-014 — Admin Operations Foundation is COMPLETE. Implementation commit:
`abe21c18daa99af6ace6ffd9a86351b4ebf2f900`; tag: `task-014-complete`.
Independent Reviewer: APPROVE. Validation: PASS. The application now provides
an admin-only operational read boundary through scoped database RPCs, atomic
Provider publication, and atomic Provider-claim review with owner-membership
promotion and conflict rollback. Raw import payloads and unrelated private
data remain undisclosed, with localized protected operations UI and no role
management or later-domain functionality.

TASK-015 — Public Alpha Launch Readiness is COMPLETE. Implementation commit:
`6ff8465ed2ece5f226345c65a735e53065b524b5`; tag: `task-015-complete`.
Independent Reviewer: APPROVE. Validation: PASS. Public active-Provider
browse/search/detail, safe Auth redirects, claim/admin privacy boundaries,
non-sensitive no-store health output, baseline response headers, and the
classified Public Alpha readiness evidence are documented and verified. No
schema change, elevated application client, hosted mutation, secret, or later
domain was introduced.

Corrected autonomous sequence:
TASK-016 Provider Catalog & Ingestion Foundation; TASK-017 Provider Search &
Discovery; TASK-018 Public Experience & Bilingual UX (LOCAL DEMO-SAFE);
TASK-019 Authentication, Claim & Admin Experience (FULL-FUNNEL DEMO); and
TASK-020 Public Alpha Release Candidate (PUBLIC ALPHA RELEASE CANDIDATE).
TASK-021 is complete and closed. TASK-022 through TASK-026 are complete and
closed. The historical TASK-021 implementation, specification, completion
commit, and tag remain authoritative and must not be reopened. TASK-027
through TASK-031 are closed history. The current authorized planning wave is
TASK-036 Admin Console Shell & Operations UX → TASK-037 Provider Data
Completeness & Canonical Intake Contract → TASK-038 Provider Import Workbench
& Automated Mapping → TASK-039 Taxonomy Governance UX & Identifier Automation
→ TASK-040 Provider Portal Shell & Account Entry → TASK-041 Provider Onboarding,
Create & Claim Activation → TASK-042 Provider Profile & Location Management →
TASK-043 Program & Session Management → TASK-044 Occurrence, Capacity &
Publishing Operations. TASK-045 through TASK-048 are closed history. The
current authorized wave is TASK-049 through TASK-052 and stops before
TASK-053; TASK-053 and later remain unauthorized.

TASK-040 is COMPLETE. Implementation commit: `3d687c9`; tag:
`task-040-complete`. Independent Reviewer: APPROVE. Validation:
REPOSITORY-VERIFIED repository gates and candidate-bound evidence;
HOST-VERIFIED authenticated Provider portal routing, authorization, responsive
navigation, bilingual UI, public preview, and Admin-boundary coverage. The
current task is TASK-041 in PLAN / Developer-ready state. The Provider portal
shell is available without introducing a new schema, platform role, service
client, or later-task product scope. The authorized wave remains bounded and
stops before TASK-045.

TASK-041 is COMPLETE. Implementation commit: `7a4e445`; tag:
`task-041-complete`. Independent Reviewer: APPROVE. Validation:
REPOSITORY-VERIFIED repository gates and candidate-bound evidence;
HOST-VERIFIED authenticated Provider onboarding, claim and membership
authorization, duplicate handling, mobile, EN/ZH, and public regression
coverage. The current task is TASK-042 in PLAN / Developer-ready state. The
authorized wave remains bounded and stops before TASK-045.

TASK-042 is COMPLETE. Implementation commit: `d034dc2`; tag:
`task-042-complete`. Independent Reviewer: APPROVE. Validation:
REPOSITORY-VERIFIED repository gates and candidate-bound evidence;
HOST-VERIFIED Provider profile and Location authorization, optimistic
conflicts, public projection, RLS, mobile, and EN/ZH coverage. The generic
controller recovery excluded only generated root-level E2E server logs from
candidate identity; the approved TASK-042 product candidate was unchanged.
The current task is TASK-043 in PLAN / Developer-ready state. The authorized
wave remains bounded and stops before TASK-045.

TASK-043 is COMPLETE. Implementation commit: `4ef56d3`; tag:
`task-043-complete`. Independent Reviewer: APPROVE. Validation:
REPOSITORY-VERIFIED repository gates and candidate-bound evidence;
HOST-VERIFIED Program/Session authorization, business-input validation,
recurrence and timezone/DST regression coverage, public projection, RLS,
mobile, and EN/ZH coverage. TASK-044 was the next and final authorized task
in the bounded wave.

TASK-044 is COMPLETE. Implementation commit: `25ec6faf312975839bc4cb6ec820f012f11659bd`; tag:
`task-044-complete`. Independent Reviewer: APPROVE. Validation:
REPOSITORY-VERIFIED repository gates and candidate-bound evidence;
HOST-VERIFIED occurrence and inventory authorization, capacity invariants,
optimistic concurrency, public projection, RLS, mobile, and EN/ZH coverage.
Operator capacity is editable while held/reserved/confirmed counters remain
system-owned; enrollment, booking, attendance, payment, and later-domain
functionality remain out of scope.

TASK-045 is COMPLETE. Implementation commit: `a1e9f476c47e58132d79bf25eddd94761854d820`; tag:
`task-045-complete`. Independent Reviewer: APPROVE. Validation:
REPOSITORY-VERIFIED workspace composition, identity-bound server reads,
typecheck, and diff check; HOST-VERIFIED authenticated Provider management,
claim/membership, mobile, Chinese, and anonymous redirect coverage. The
account-level `/provider` workspace composes existing memberships and
claimant-scoped requests without a duplicate portfolio model or global role.
TASK-046 through TASK-048 are closed history; TASK-049 through TASK-052 are the
current authorized Provider Portal hardening wave.

TASK-046 is COMPLETE. Implementation commit: `1d49a3ff39c8c40faa41e949497089e0eb873882`; tag:
`task-046-complete`. Independent Reviewer: APPROVE after remediation review
of the initial missing Inventory Gate document. Validation:
REPOSITORY-VERIFIED canonical Provider creation payload/type coverage, DB
projection, diff check, and candidate-bound inventory; HOST-VERIFIED
authenticated Provider creation with optional initial Location, claim and
membership RLS, mobile Chinese UI, anonymous workspace redirect, and public
regression coverage. Technical identity, slug, timestamps, actor identity,
creator membership, and initial Location persistence remain server-owned.
TASK-047 is COMPLETE. Implementation commit: `e4ef93692a139ba512e728fa2f56a556bc90154d`; tag:
`task-047-complete`. Independent Reviewer: APPROVE after the explicitly
authorized final task-scoped recovery review. Validation: REPOSITORY-VERIFIED
format, lint, typecheck, 237 unit tests, build, migration reset/lint/generated
types; HOST-VERIFIED claim/admin RLS and private evidence storage integration.
The final recovery adds bounded evidence reservation leases, claimant-scoped
expired-reservation cleanup through the authenticated Storage API, and safe
retry/concurrency accounting without weakening private evidence boundaries.
TASK-048 is now initialized from the final TASK-047 closure state.

TASK-048 is COMPLETE. Implementation commit: `db4040c3328a7a42621ef9ef0f67c2a9d81eadc1`; tag:
`task-048-complete`. Independent Reviewer: APPROVE in normal review cycle
1/4. Validation: REPOSITORY-VERIFIED context-switcher tests, typecheck,
build, diff check, and complete automation suite; HOST-VERIFIED authenticated
multi-Provider workspace switching, All Providers workspace, direct
unauthorized context handling, mobile navigation, Chinese UI, public preview,
and existing Provider domain flows. Managed Provider selection remains based
on the database-owned canonical management relationship; claims remain
portfolio items and do not grant Provider access.

TASK-045 through TASK-048 are the completed Provider account and Claim wave.
TASK-047 closed at implementation commit `e4ef936` with tag
`task-047-complete`; TASK-048 closed at implementation commit `db4040c` with
tag `task-048-complete`. TASK-049 through TASK-052 are the authorized ordered
Provider Portal hardening wave, initialized from final post-TASK-048 HEAD.
Automation stops before TASK-053; TASK-053 and later remain unauthorized.
TASK-053 is COMPLETE. Implementation commit: `c800a4e`; tag:
`task-053-complete`. Independent Reviewer: APPROVE in normal review cycle
0/4 after the TASK-053 candidate passed the PRE_REVIEW_GATE. Validation:
REPOSITORY-VERIFIED account profile validation, profile action and component
tests, TypeScript/build and diff checks; HOST-VERIFIED authenticated account
profile and security navigation, zero-Provider workspace entry, mobile
navigation, and localized Provider module terminology. The approved candidate
remained unchanged during closure; generated E2E server logs and the permitted
baseline documentation edit were excluded from the implementation commit.
Automation stops before TASK-054; TASK-054 and later remain unauthorized.
TASK-049 is COMPLETE. Implementation commit: `6aa2798`; tag:
`task-049-complete`. Independent Reviewer: APPROVE in normal review cycle
2/4 after the initial account-navigation and shared-shell findings were
resolved. Validation: REPOSITORY-VERIFIED 62 test files / 238 tests,
typecheck, lint, formatting, production build, and diff check; HOST-VERIFIED
targeted authenticated Provider portal, mobile drawer, bilingual navigation,
auth-state entry, shell-preserved create/claim/preview, and existing domain
regression coverage. The Provider Portal hardening candidate preserves
server-authorized manageable-Provider context and hides technical identifiers.
The current task is TASK-050 in PLAN / Developer-ready state. The authorized
wave remains bounded and stops before TASK-053.
TASK-050 is COMPLETE. Implementation commit: `86912ab`; tag:
`task-050-complete`. Independent Reviewer: APPROVE in normal review cycle
2/4 after the canonical-spec, taxonomy-error, and taxonomy-assignment findings
were resolved. Validation: REPOSITORY-VERIFIED 62 test files / 238 tests,
typecheck, lint, formatting, production build, and diff check; HOST-VERIFIED
Provider onboarding, canonical taxonomy selectors, claim relationship and
private evidence UX, mobile, EN/ZH, and Provider/Location/Program/Session
regression coverage. The current task is TASK-051 in PLAN / Developer-ready
state; its fresh baseline is prepared by the normal next-task activation path.
The authorized wave remains bounded and stops before TASK-053.
TASK-051 is COMPLETE. Implementation commit: `505baab`; tag:
`task-051-complete`. Independent Reviewer: APPROVE after the authorized
closure-only recovery verified that the committed candidate was semantically
identical to the approved candidate. Validation: REPOSITORY-VERIFIED and
HOST-VERIFIED Runtime Investigation Gate, Provider module isolation/loading
states, bounded aggregate RPCs, RLS/security, timezone/DST and inventory
invariant regressions, desktop/mobile browser coverage, and PRE_REVIEW_GATE.
The generic controller now validates either the approved worktree candidate or
an exact implementation commit before `begin-closing`; the closure recovery
did not change the TASK-051 product candidate or consume a normal review
cycle. TASK-052 is now the current authorized task in PLAN with a fresh
baseline after this closure-state documentation commit. Automation remains
bounded and stops before TASK-053.
TASK-052 is COMPLETE. Implementation commit: `aef4a0d20e09852de396335ef1e7c75b699ae139`; tag:
`task-052-complete`. Independent Reviewer: APPROVE in normal review cycle
3/4 after the validation handoff and Simplified Chinese terminology findings
were resolved. Validation: REPOSITORY-VERIFIED typecheck, lint, formatting,
diff check, localized Provider module labels and browser assertions;
HOST-VERIFIED authenticated Provider walkthrough, Claim/context preservation,
multi-Provider switching, mobile navigation, independent TASK-051 module
settlement, and existing security/regression coverage. The Provider Portal UX
contract documents account versus Provider context, Claim versus management,
platform options, technical-field hiding, localized states, and responsive
navigation. Automation stops before TASK-053; TASK-053 and later remain
unauthorized.

## REL-15 报名流程更新（未发布）

REL-15 进度以 [报名旅程](../reports/ENROLLMENT_JOURNEY.md) 为准。隔离库测试至迁移 56，未上线。

## REL-16 商家工作流（未发布）

负责人要求支付后置，优先商家注册、认领及课程管理。当前进度见[机构旅程](../reports/MERCHANT_JOURNEY.md)。

## REL-16E 机构实测（未发布）

REL-16E 已用隔离 PostgreSQL、Auth、REST 和 Storage 完成注册、创建、启用、认领、补件、审批、发课、排课、名额、确认、候补、名单和取消。仅第三组为最终脚本从头一次连续通过。迁移 57 待托管环境核验。

## 线上测试同步

本次已在关联的 Elumi360 测试项目应用迁移 55–57，复查无待执行项。迁移前后核心业务记录总数一致。未同步本地合成数据。当前域名用于测试，正式域名另定。部署核验见 [部署说明](../docs/DEPLOYMENT.md)。
