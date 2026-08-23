# Elumi360 Automation Governance

**AUTOMATION_GOVERNANCE_VERSION = 2**

This is the durable automation contract. Chat prompts are role adapters only;
workflow truth is recovered from this document, the current TASK specification,
the deterministic controller, and Git.

## Sources of truth and roles

- Git and the repository are implemented truth.
- The current TASK specification is the execution and acceptance contract.
- `C:\Elumi360-Automation\pilot.ps1` and its state are workflow truth.
- This document defines durable automation rules.
- `docs/PROJECT_STATE.md` is a concise current handoff, not a second history.

Worker A is Developer + Fixer. Worker B is Independent Reviewer + Closer.
Persistent workers never self-delete or self-disable. `STOPPED` means NOOP and
manual recovery required; it never means worker deletion.

## Lifecycle and state completeness

The normal lifecycle is:

`DEVELOPER_READY → DEVELOPING → PRE_REVIEW_GATE → HOST_VALIDATION_REQUIRED
when required → READY_FOR_REVIEW → REVIEWING → CHANGES_REQUIRED or APPROVED
→ FIXER or CLOSING → CLOSED/NEXT TASK`.

`STOPPED/MANUAL_RECOVERY_REQUIRED` is the bounded safety path. Every reachable
nonterminal controller state must have entry conditions, owner, allowed
actions, success and failure edges, review accounting, evidence requirements,
closure and cleanup semantics, next-task behavior, task isolation, and
terminal behavior. State-graph regression tests enforce this invariant.

## Baseline, candidate, and evidence

At activation the controller records task id, baseline HEAD, governance and
protocol versions, exact approved local worktree exceptions, review budget, and
task-specific gate requirements. A candidate fingerprint is a deterministic
SHA-256 over task id, baseline HEAD, and the canonically sorted complete
reviewable change set: tracked modifications, additions, deletions, and
relevant untracked task files. Only explicit approved exceptions and
controller-local state are excluded. Timestamps are never input.

Validation and host evidence belong to `task_id + candidate fingerprint`. Any
content change makes prior evidence stale and requires the final gate again.
Evidence uses only `REPOSITORY-VERIFIED`, `HOST-VERIFIED`, or `UNVERIFIED`;
secrets and raw credentials are never recorded.

## PRE_REVIEW_GATE and host validation

Worker A completes implementation, the full Developer acceptance-criteria
sweep, required tests, required authoritative host validation, and all
reviewable evidence documents. The candidate is then finalized and the
controller runs final format, lint, typecheck, build/tests, and other required
deterministic gates. Evidence must match the final candidate before
`READY_FOR_REVIEW` is allowed.

Format, lint, typecheck, build, generated-type, stale-evidence, or missing-host
failures route to Worker A and consume zero Independent Review cycles. If a
required host check cannot run, use `HOST_VALIDATION_REQUIRED`; never fabricate
HOST PASS.

## Review, worktree, and closure rules

TASK-030 and TASK-031 have a maximum of four normal Independent Review cycles;
future tasks default to four unless their approved contract says otherwise.
No worker self-authorizes a fifth cycle, hotfix review, or second remediation;
exhaustion stops the controller for manual recovery.

Cycle 1 is exhaustive and records `FULL_TASK_REVIEW_COMPLETED = true`. Later
findings are `ORIGINAL`, `REGRESSION`, or `LATE_DISCOVERED` and verify prior
findings, fixes, sibling paths, and regression. Only valid Reviewer `APPROVE`
permits closure. Approval locks task id plus candidate fingerprint; any change
rejects closure and requires gate and review again. The Closer commits only the
locked candidate and updates PROJECT_STATE by repository convention.

Worktree safety is lifecycle-aware: unexpected unrelated pre-task changes block
activation; current-task changes are expected in-task; closure accepts only the
approved candidate and excludes known unrelated local files.

## Recovery, security, and wave

Manual recovery is task-scoped and records reason, owner, authorized action,
attempt limit, source and success/failure targets, and candidate when relevant.
It becomes inactive when its owning task closes and cannot affect the next
task. Historical TASK-024 through TASK-029 records remain immutable.

Existing Elumi360 security rules remain binding: no secrets, service-role
browser clients, elevated `NEXT_PUBLIC_*` credentials, client-trusted identity,
or unnecessary hosted Supabase mutation. Database-owned authorization and
verified server identity remain authoritative.

The authorized wave is TASK-027 through TASK-031. The controller stops before
TASK-032, which is neither started nor inferred.

## Automation Contract fields

Each active TASK contract declares governance version, review budget,
authoritative host required, DB reset, DB lint, generated DB types, RLS/security
validation, browser E2E, mobile, EN/ZH, required PRE_REVIEW_GATE, Reviewer
approval required for closure, and the wave stop boundary.
