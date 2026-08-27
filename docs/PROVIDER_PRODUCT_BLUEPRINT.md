# Provider Product Blueprint

This is the binding UX contract for the existing Provider Portal. It freezes
navigation and acceptance before TASK-055 implementation.

## Account and Provider information architecture

Every authenticated Provider workspace has: My Providers (`我的服务机构`),
Create Provider (`创建服务机构`), Claim Provider (`认领服务机构`), Claim
Applications (`认领申请`), and Account (`账户`). This shell remains visible
when there are zero manageable Providers.

After a genuinely manageable Provider is selected, the same shell adds:
Overview (`概览`); Organization (`机构`) with Profile (`机构资料`) and
Locations (`地点`); Courses (`课程`) with Courses and Sessions (`开课计划`);
Operations (`运营`) with Schedule (`日程`) and Capacity (`容量与名额`); and
View Public Page (`查看公开页面`). Pending, needs-information, and rejected
Claims never appear as management contexts.

## Page contract

| Surface                  | Purpose / primary action                                                       | Required states and responsive contract                                                                     |
| ------------------------ | ------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------- |
| Provider entry           | Anonymous: Login/Start; authenticated: enter workspace or authorized dashboard | loading, recoverable error; marketing only for anonymous; desktop/mobile                                    |
| Provider workspace       | Choose/manage portfolio; Create, Claim, Applications                           | zero actionable empty, one direct dashboard, multiple chooser, unauthorized denied; shell on desktop/mobile |
| Create Provider          | Create a business Provider using controlled options                            | validation, submitting, success portfolio/dashboard, error; no technical fields; shell on desktop/mobile    |
| Claim search/select      | Find an existing Provider and start claim                                      | empty/no match, error, selected result, shell on desktop/mobile                                             |
| Claim form/detail        | Explain relationship, upload private evidence, track status/resubmit           | loading, pending, needs information, rejected, approved, private evidence errors; shell on desktop/mobile   |
| Account profile/security | Manage personal account fields and reach security/logout                       | read-only email context, validation, success/error, responsive account shell                                |
| Overview                 | Show truthful setup next actions or current-domain summary                     | loading, useful empty/success/error; selected Provider context                                              |
| Provider profile         | Maintain business information                                                  | controlled Provider type/taxonomy, validation/success/error; no UUID/slug/source fields                     |
| Locations                | List and add/edit real operating locations                                     | actionable empty, list success, recoverable error; desktop/mobile                                           |
| Courses                  | Manage Programs as business-facing courses                                     | empty/list/form states; taxonomy reuse; desktop/mobile                                                      |
| Sessions                 | Manage opening plans/cohorts                                                   | human recurrence/time controls; preserve timezone/DST; desktop/mobile                                       |
| Schedule                 | View Occurrences as dates/times tied to course/session/location                | empty/list/error; no raw timestamp dump; desktop/mobile                                                     |
| Capacity                 | View/edit persisted Inventory capacity/count truth                             | actionable empty/success/error; preserve concurrency; desktop/mobile                                        |
| Public preview           | View the Provider’s public projection                                          | loading, not-found/unauthorized, success; never expose private claims/evidence                              |

Every page uses a clear heading, primary and secondary actions, semantic
loading/empty/error/success feedback, server-derived authorization, obvious
selected navigation, and mobile-safe layout. Internal values such as UUID,
slug, source keys, provenance IDs, membership/evidence/storage IDs, raw RRULE,
internal enum values, and raw timestamps are system-generated or hidden.

## Controlled values and terminology

Forms reuse canonical Provider Type and Taxonomy/category hierarchy sources;
they do not maintain duplicate client lists. Product language is Provider →
服务机构/机构, Program → 课程, Session → 开课计划, Occurrence → 日程/上课日期,
Inventory → 容量与名额, Provider Claim → 服务机构认领/认领申请.

## Golden Journeys

1. **GJ-1 Create:** Register/Login → workspace → Create Provider → controlled
   data → create → dashboard.
2. **GJ-2 Existing:** Login → authenticated Provider entry → existing dashboard.
3. **GJ-3 Claim:** Find → Claim → private evidence → Needs Information →
   supplemental evidence/resubmit → approved fixture → manageable Provider.
4. **GJ-4 Operate:** Dashboard → Location → Course → Session → Schedule →
   Capacity → Public Page.
5. **GJ-5 Portfolio:** workspace → Provider A → Provider B → All Providers,
   with no data/context leakage.

TASK-054 freezes this blueprint. TASK-055–058 may refine implementation only
within this contract and must record future-domain discoveries rather than
implementing them.
