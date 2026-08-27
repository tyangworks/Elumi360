# TASK-058 — Provider Golden Journey, Visual QA & Release Gate

Status: AUTHORIZED, sequentially after TASK-057 closure; final task before the
controller stop boundary.

## Objective

Release-gate the existing Provider Portal as a coherent, usable product.
Add no new business functionality unless a required journey reveals an
in-scope regression.

## Required proof

First prove TASK-054 runtime identity matches the exact candidate. Run real
browser Golden Journeys: A create through public page; B Claim, private
evidence, Needs Information, supplemental evidence, resubmit, approved
fixture, and manageable Provider; C existing Provider direct entry; D
Provider A/B chooser and isolation; and E representative mobile critical
flows. Inspect rendered sidebar/drawer, selected states, headings, spacing,
cards, forms, selects, upload, badges, lists, loading/empty/error/success, and
screenshots for critical states. Pixel perfection is not required, but no
Critical/High/Medium product defect may remain.

Create `docs/TASK-058_FOUNDER_ACCEPTANCE.md` with 10–15 nontechnical checks.
Preserve Auth, relationships, claims/evidence, taxonomy, TASK-033/034,
TASK-051/053, and TASK-055–057 regression suites. Use repository/runtime,
journey, visual, security, and documentation evidence; tests alone are not
product approval.

## Acceptance

AC058-01 through AC058-18 require candidate-bound runtime, all Golden
Journeys, mobile, visual review/screenshots, no dead navigation/auth-state or
technical-field leakage, no High/Medium findings, security regressions,
Founder checklist, PRE_REVIEW_GATE, Reviewer APPROVE, normal closure, and
controller STOP before unauthorized TASK-059.

## Out of scope

All later business domains and TASK-059+.
