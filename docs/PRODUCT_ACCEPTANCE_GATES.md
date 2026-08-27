# Provider Product Acceptance Gates

For UI-heavy Provider tasks, passing repository tests is necessary but does
not establish product acceptance. Reviewer `APPROVE` requires every gate
applicable to the task, with evidence bound to the candidate fingerprint.

## Gate 1 — Repository

Format, lint, strict typecheck, build, relevant unit/integration/E2E tests,
`git diff --check`, documentation checks, and required database/RLS/security
checks pass. Generated database types are regenerated through the canonical
workflow and never hand-edited.

## Gate 2 — Authoritative Runtime

The host and browser target the current candidate. Evidence identifies the
repository/runtime identity, candidate/build identity where available, local
port, environment, process ownership, and stale-runtime decision. Unknown
processes and hosted/production mutation are out of scope. Runtime identity
must never expose secrets.

## Gate 3 — Product Journey

Real browser interaction completes the task’s applicable Golden Journey
segments. Evidence proves visible controls are clicked, routes/context change,
headings or landmarks appear, and data settles to SUCCESS, EMPTY, or a
recoverable ERROR. Authorization and Provider A/B isolation are checked.

## Gate 4 — Visual / Interaction

The rendered desktop and mobile UI is inspected for shell, navigation,
selected state, hierarchy, spacing, forms, controlled inputs, upload, badges,
lists, loading, empty, error, and success behavior. Screenshots/artifacts are
provided for critical states. Pixel-perfect comparison is not required unless
the repository already supports it reliably.

## Verdict rule

Worker B reviews the actual authoritative host for UI-heavy tasks. Automated
source tests or route-presence assertions alone cannot produce approval.
Critical, High, or Medium product findings block approval; LOW cosmetic
preferences do not. Evidence must be labelled `REPOSITORY-VERIFIED`,
`HOST-VERIFIED`, or `UNVERIFIED` accurately.
