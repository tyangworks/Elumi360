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

Candidate identity is the SHA-256 of the task id, exact baseline identity, and
the canonically sorted semantic task change set. The controller normalizes
working-tree/index content and baseline-to-implementation-commit content to
the same Git content identity, so an exact approved candidate remains equal
across the legitimate uncommitted-to-committed transition. Closure still
rejects changed approved content, extra substantive commit content, and
unexpected post-commit worktree changes. Repository-backed forward
reconciliation may advance a demonstrably stale controller only when a
completion tag, reachable history, PROJECT_STATE closure, next-task
not-started evidence, and wave boundary all agree; it never manufactures or
repeats closure.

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

### Routine Local Environment Self-Healing

Routine Local Environment Self-Healing is enabled by default for every future
Elumi360 task and autonomous wave unless a later approved Automation Governance
version explicitly supersedes it. It covers low-risk, reversible,
project-local development and test-runtime friction: a healthy compatible
server that can be reused; a stale Elumi360-owned development/E2E server; an
orphaned Elumi360-owned Node/test process; a missing or temporarily
unresponsive local server; transient startup or command failures; temporary
project-local runtime artifacts; and temporary reduced-Supabase test-runtime
unavailability. Port 3100 is only one example.

The required pattern is `DIAGNOSE → SAFE SELF-HEAL → RETRY → CONTINUE`, with
bounded attempts and zero Independent Review cycles consumed. A healthy
compatible server is reused. A clearly stale Elumi360-owned server or
orphaned project-owned test process may be safely reclaimed and restarted with
the canonical repository command. Unrelated or unknown processes are never
automatically terminated, and Node processes must never be broadly killed.

Self-healing may use bounded health checks and safe restarts of the current
task's authorized local test runtime. Actions remain local, project-scoped,
low-risk, reversible, and diagnosable: never disable tests, weaken
validation/security, change firewall/network/Podman/WSL configuration, delete
user files or data, mutate hosted Supabase, expose secrets, or reset a
database unless the current task contract authorizes that reset. Unrelated
worktree changes must not be removed.

After bounded attempts are exhausted, or when ownership, safety,
authorization, data-loss, security, hosted-infrastructure, elevated-access,
system-configuration, or persistent-defect boundaries exist, use the normal
`MANUAL_RECOVERY_REQUIRED` path. Routine inconvenience alone is not enough.
The controller records the generic issue class, recoverability, attempt count,
and maximum attempts inside the Developer/validation lifecycle; review
accounting remains unchanged.

Existing Elumi360 security rules remain binding: no secrets, service-role
browser clients, elevated `NEXT_PUBLIC_*` credentials, client-trusted identity,
or unnecessary hosted Supabase mutation. Database-owned authorization and
verified server identity remain authoritative.

TASK-049 through TASK-053 are closed history. TASK-054 through TASK-058 are
the current authorized Provider product quality reset wave. All five
canonical specifications must exist before TASK-054 activation; the
deterministic controller stops before TASK-059. TASK-059 and later are not
authorized. Persistent Worker A/B contracts remain task-number agnostic; the
deterministic controller is the sole executable authority for this range.

For UI-heavy tasks, PRE_REVIEW_GATE also requires the applicable repository,
authoritative-runtime, product-journey, and visual/interaction evidence gates
defined in `docs/PRODUCT_ACCEPTANCE_GATES.md`. Worker B must inspect actual
host/browser behavior; repository test success alone cannot produce
`APPROVE`.

### Worker Execution Continuity / Work-Conserving Execution

Worker invocations are work-conserving while ownership remains with the
worker, safe actionable work remains, and no hard external execution limit has
been reached. A controller phase transition alone is not a valid reason to
terminate an invocation. Worker A continues from PLAN into DEVELOPING,
validation, self-healing, and PRE_REVIEW_GATE in the same invocation when
possible; it normally exits only on ownership transfer, a genuine manual
recovery boundary, or a hard runtime limit. Worker B continues review and
current-task closure through CLOSING, resolving and passing the current
implementation commit rather than reusing stale prior-task metadata. Runtime
limits resume automatically from the persisted state on the next scheduled
invocation.

Status reports must distinguish `CONTROLLER RESULT`, `WORKER ROUTING
DECISION`, `ENVIRONMENT BLOCKER`, and `REPOSITORY/TRUTH BLOCKER`. A worker
must not report a routing decision such as “controller blocked” when the
deterministic controller did not return that result. External worker prompts
are not repository truth; canonical replacement contracts live in the
automation workspace when scheduler definitions are not locally available.

Persistent Worker contracts are task-number agnostic. They must not duplicate
an authorized range or stop boundary from any historical or future wave. The
deterministic controller is the sole executable authority for the active wave
range and stop boundary, interpreted with the current TASK specification and
this governance document. Workers may start work only when the current
controller authorizes the current task and phase; a STOPPED controller result
is the only worker basis for reporting an authorized wave as complete.

## Automation Contract fields

### Task Baseline Rollover

Each task receives a fresh baseline at activation from the final repository
HEAD after the previous task's complete closure. Baseline, candidate, evidence,
approval, implementation, and recovery metadata are task-scoped and must never
leak across task boundaries. Closure advances the controller with active
task-scoped metadata cleared; the next task's baseline is prepared from the
resulting repository HEAD after any legitimate closure-state documentation.

Each active TASK contract declares governance version, review budget,
authoritative host required, DB reset, DB lint, generated DB types, RLS/security
validation, browser E2E, mobile, EN/ZH, required PRE_REVIEW_GATE, Reviewer
approval required for closure, and the wave stop boundary.
Routine Local Environment Self-Healing is inherited by default. A task may
restrict a specific recovery action only with a concrete approved safety
reason; the full policy is not copied into individual TASK specifications.
